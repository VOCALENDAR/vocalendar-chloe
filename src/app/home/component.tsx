import { CalendarOptions } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import integrationPlugIn from '@fullcalendar/interaction'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import AndroidIcon from '@mui/icons-material/Android'
import AppleIcon from '@mui/icons-material/Apple'
import CloseIcon from '@mui/icons-material/Close'
import XIcon from '@mui/icons-material/X'
import {
  Avatar,
  Box,
  Button,
  Drawer,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { MouseEventHandler, useEffect, useRef, useState } from 'react'
import SearchBox from '../../_features/searchBox'
import SearchList from '../../_features/searchList'
import ShowEventData from '../../_features/showEventData'
import { useSearchListSelectedContext } from '../../_provider/searchListSelectedContext'
import { SearchTextProvider } from '../../_provider/searchTextContext'
import { Event } from '../types/event'
import './fullcalendar.css'

type Props = {
  calendarRef: React.RefObject<FullCalendar>
  goNext: () => void
  goPrev: () => void
  goToday: MouseEventHandler<HTMLButtonElement>
  changeView: MouseEventHandler<HTMLButtonElement>
  toggleShowDayEvent: MouseEventHandler<HTMLButtonElement>
  calendarTitle: string
  showEventData?: Event
  setShowEventData: React.Dispatch<React.SetStateAction<Event | undefined>>
} & Required<Pick<CalendarOptions, 'eventSourceSuccess' | 'eventClick' | 'eventSources'>>

/**
 * VOCALENDAR HOMEのView Component
 * @param props
 * @returns
 */
const Home: React.FC<Props> = props => {
  // TODO FullcalendarがAPIを2回発行するのでなんとかしたい
  const drawerWidth = '320px'
  const [isOpenSearchDialog, setOpenSearchDialog] = useState(false)
  const [isHideAllDays, setHideAllDays] = useState(false)
  const [searchAnimationKey, setSearchAnimationKey] = useState(0)
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null)
  const { selectedEvent, setSelectedEvent } = useSearchListSelectedContext()
  // 600px未満をスマホ扱いにする
  const isMobile = useMediaQuery('(max-width:599.95px)', { noSsr: true })
  const viewType = props.calendarRef.current?.getApi()?.view.type
  const viewUnit = viewType == 'timeGridWeek' ? '週' : viewType == 'timeGridDay' ? '日' : '月'
  const toggleAllDay = (event: React.MouseEvent<HTMLElement>) => {
    props.toggleShowDayEvent(event as React.MouseEvent<HTMLButtonElement>)
    setHideAllDays(!isHideAllDays)
  }
  // スマホでは「戻る」で詳細→一覧→カレンダーと1段階ずつ戻れるよう、
  // オーバーレイを開くたびに履歴を1つ積む（URLは変えない）
  type OverlayLayer = 'search-list' | 'search-detail' | 'event-detail'
  const overlayStackRef = useRef<OverlayLayer[]>([])
  const pushOverlayLayer = (layer: OverlayLayer) => {
    if (overlayStackRef.current[overlayStackRef.current.length - 1] === layer) return
    window.history.pushState({ vocalendarOverlay: layer }, '', window.location.href)
    overlayStackRef.current = [...overlayStackRef.current, layer]
  }
  // 検索詳細・カレンダーのイベント詳細は開く操作がこのコンポーネントの外にあるため、表示状態を見て履歴を積む
  useEffect(() => {
    if (!isMobile) return
    if (isOpenSearchDialog && selectedEvent) {
      if (!overlayStackRef.current.includes('search-list')) pushOverlayLayer('search-list')
      pushOverlayLayer('search-detail')
    } else if (props.showEventData) {
      pushOverlayLayer('event-detail')
    }
  }, [isMobile, isOpenSearchDialog, selectedEvent, props.showEventData])
  // 戻る・進むのときは、移動先の履歴が指すレイヤーに表示を合わせる
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const overlay = (event.state as { vocalendarOverlay?: OverlayLayer } | null)?.vocalendarOverlay
      if (!overlay && overlayStackRef.current.length === 0) return
      if (overlay === 'search-detail') {
        overlayStackRef.current = ['search-list', 'search-detail']
        setOpenSearchDialog(true)
      } else if (overlay === 'search-list') {
        overlayStackRef.current = ['search-list']
        setOpenSearchDialog(true)
        setSelectedEvent(undefined)
        props.setShowEventData(undefined)
      } else if (overlay === 'event-detail') {
        overlayStackRef.current = ['event-detail']
        setOpenSearchDialog(false)
        setSelectedEvent(undefined)
      } else {
        overlayStackRef.current = []
        setOpenSearchDialog(false)
        setSelectedEvent(undefined)
        props.setShowEventData(undefined)
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [props.setShowEventData, setSelectedEvent])
  // ×ボタン等で閉じるときは、履歴を積んである場合は戻る操作に寄せて履歴を溜めない
  const closeSearchDetail = () => {
    if (overlayStackRef.current[overlayStackRef.current.length - 1] === 'search-detail') {
      window.history.back()
    } else {
      setSelectedEvent(undefined)
    }
  }
  const closeSearch = () => {
    if (overlayStackRef.current.length > 0) {
      window.history.back()
    } else {
      setOpenSearchDialog(false)
      setSelectedEvent(undefined)
    }
  }
  const closeEventDetail = () => {
    if (overlayStackRef.current[overlayStackRef.current.length - 1] === 'event-detail') {
      window.history.back()
    } else {
      props.setShowEventData(undefined)
    }
  }
  // スマホではカレンダーを横にフリックして前へ・次へ移動できるようにする
  const calendarWrapRef = useRef<HTMLDivElement>(null)
  const touchStartRef = useRef<{
    x: number
    y: number
    time: number
    id: number
    lastX: number
    lastTime: number
    velocity: number
  } | null>(null)
  const lastSwipeAtRef = useRef(0)
  const swipeAnimatingRef = useRef(false)
  const swipeOffsetRef = useRef(0)
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const resetCalendarTransform = (animate: boolean) => {
    const element = calendarWrapRef.current
    swipeOffsetRef.current = 0
    if (!element) return
    // 少しだけ行き過ぎて戻る、柔らかいバネのような動きにする
    element.style.transition = animate ? 'transform 300ms cubic-bezier(0.34, 1.25, 0.64, 1)' : ''
    element.style.transform = ''
  }
  const onCalendarTouchStart = (event: React.TouchEvent) => {
    if (!isMobile || swipeAnimatingRef.current || event.touches.length !== 1) {
      touchStartRef.current = null
      return
    }
    const touch = event.touches[0]
    // 画面端はiOS Safariの戻る・進むジェスチャーと競合するため除外する
    if (touch.clientX < 24 || touch.clientX > window.innerWidth - 24) {
      touchStartRef.current = null
      return
    }
    const now = Date.now()
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: now,
      id: touch.identifier,
      lastX: touch.clientX,
      lastTime: now,
      velocity: 0,
    }
    resetCalendarTransform(false)
  }
  const onCalendarTouchMove = (event: React.TouchEvent) => {
    const start = touchStartRef.current
    if (!start || event.touches.length !== 1) return
    const touch = event.touches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    const now = Date.now()
    if (now > start.lastTime) {
      const instantVelocity = (touch.clientX - start.lastX) / (now - start.lastTime)
      start.velocity = start.velocity * 0.6 + instantVelocity * 0.4
      start.lastX = touch.clientX
      start.lastTime = now
    }
    // 縦方向が優勢な動きはスクロールとして扱い、フリック判定をやめる
    if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx) * 0.58) {
      touchStartRef.current = null
      resetCalendarTransform(true)
      return
    }
    // 指の動きにほぼそのまま追随させる（再レンダリングを避けてDOMを直接操作）。
    // 大きく引いたときだけ、少し重みのある抵抗をかける
    if (Math.abs(dx) > 4 && !prefersReducedMotion()) {
      const element = calendarWrapRef.current
      if (element) {
        const distance = Math.abs(dx)
        const offset = Math.sign(dx) * (distance <= 140 ? distance : 140 + (distance - 140) * 0.45)
        swipeOffsetRef.current = offset
        element.style.transition = ''
        element.style.transform = `translateX(${offset}px)`
      }
    }
  }
  const navigateWithSwipeAnimation = (direction: 1 | -1) => {
    lastSwipeAtRef.current = Date.now()
    const element = calendarWrapRef.current
    if (!element || prefersReducedMotion()) {
      resetCalendarTransform(false)
      if (direction < 0) {
        props.goNext()
      } else {
        props.goPrev()
      }
      return
    }
    swipeAnimatingRef.current = true
    // 今の月をフリック方向へ送り出してから、次の月を反対側から滑り込ませる
    const outOffset = direction * Math.max(Math.abs(swipeOffsetRef.current), Math.min(element.offsetWidth * 0.45, 220))
    element.style.transition = 'transform 150ms ease-in'
    element.style.transform = `translateX(${outOffset}px)`
    window.setTimeout(() => {
      if (direction < 0) {
        props.goNext()
      } else {
        props.goPrev()
      }
      element.style.transition = 'none'
      element.style.transform = `translateX(${-direction * 72}px)`
      void element.offsetWidth // アニメーション開始位置を確定させる
      element.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)'
      element.style.transform = ''
      swipeOffsetRef.current = 0
      window.setTimeout(() => {
        element.style.transition = ''
        swipeAnimatingRef.current = false
      }, 280)
    }, 150)
  }
  const onCalendarTouchEnd = (event: React.TouchEvent) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start) return
    const touch = Array.from(event.changedTouches).find(changed => changed.identifier === start.id)
    if (!touch) {
      resetCalendarTransform(true)
      return
    }
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    const elapsed = Date.now() - start.time
    // 距離が短くても、素早いフリックなら移動する
    const isSwipe =
      Math.abs(dy) < Math.abs(dx) * 0.58 &&
      elapsed <= 1000 &&
      (Math.abs(dx) >= 45 ||
        (Math.abs(dx) >= 20 && Math.abs(start.velocity) >= 0.45 && Math.sign(start.velocity) === Math.sign(dx)))
    if (!isSwipe) {
      resetCalendarTransform(true)
      return
    }
    navigateWithSwipeAnimation(dx < 0 ? -1 : 1)
  }
  const onCalendarTouchCancel = () => {
    touchStartRef.current = null
    resetCalendarTransform(true)
  }
  const closeButtonSx = {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    boxShadow: 1,
    '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.95)' },
  } as const
  return (
    <>
      <Box
        className="vocalendar-main"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          rowGap: { xs: 1, sm: 0 },
          px: { xs: 0.5, sm: 0 },
        }}
      >
        <Button
          variant="text"
          startIcon={<Avatar src={'./logo.vocalendar.png'} />}
          onClick={e => setMenuAnchor(e.currentTarget)}
          sx={{ order: 1, minWidth: { xs: 'auto', sm: '64px' }, px: { xs: 0.5, sm: 1 } }}
        ></Button>
        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={() => setMenuAnchor(null)}
          slotProps={{ paper: { sx: { backgroundColor: '#f0f0f0', borderRadius: '8px' } } }}
        >
          <MenuItem
            component="a"
            href="https://vocalendar.jp/about/"
            target="_blank"
            rel="noreferrer"
            onClick={() => setMenuAnchor(null)}
          >
            Vocalendarについて
          </MenuItem>
          <MenuItem
            onClick={event => {
              toggleAllDay(event)
              setMenuAnchor(null)
            }}
            sx={{ display: { xs: 'flex', sm: 'none' } }}
          >
            {isHideAllDays ? '終日イベントを表示' : '終日イベントを隠す'}
          </MenuItem>
          <MenuItem onClick={() => setMenuAnchor(null)} sx={{ color: '#aaaaaa' }}>
            Vocalendar編集メンバー
          </MenuItem>
          <MenuItem onClick={() => setMenuAnchor(null)} sx={{ color: '#aaaaaa' }}>
            イベント登録依頼
          </MenuItem>
          <Stack direction="row" spacing={5} sx={{ justifyContent: 'center', mt: 1 }}>
            <a
              href="https://play.google.com/store/apps/details?id=jp.vocalendar&hl=ja&pli=1"
              aria-label="Google Play"
              target="_blank"
              rel="noreferrer"
            >
              <AndroidIcon sx={{ color: '#666666', fontSize: '30px' }} />
            </a>
            <a
              href="https://apps.apple.com/jp/app/vocalendar/id1548987654"
              aria-label="Apple Store"
              target="_blank"
              rel="noreferrer"
            >
              <AppleIcon sx={{ color: '#aaaaaa', fontSize: '30px' }} />
            </a>
            <a href="https://x.com/VOCALENDAR" aria-label="X" target="_blank" rel="noreferrer">
              <XIcon sx={{ color: '#666666', fontSize: '30px' }} />
            </a>
          </Stack>
        </Menu>
        <Typography
          sx={{
            fontWeight: 'bold',
            fontSize: { xs: '1.35em', sm: '1.7em' },
            order: 2,
            flexGrow: { xs: 1, sm: 0 },
            minWidth: 0,
            width: { xs: 'auto', sm: '280px' },
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {props.calendarTitle}
        </Typography>
        {/* スマホではここで改行して、操作ボタンを2段目に置く */}
        <Box sx={{ display: { xs: 'block', sm: 'none' }, flexBasis: '100%', height: 0, order: 4 }} />
        <Box
          sx={{
            display: { xs: 'flex', sm: 'contents' },
            alignItems: 'center',
            width: { xs: '100%', sm: 'auto' },
            order: 5,
          }}
        >
          <Button
            variant="contained"
            sx={{
              borderRadius: '10px',
              ml: { xs: 0.5, sm: 2 },
              minWidth: { xs: '52px', sm: '64px' },
              px: { xs: 1, sm: 2 },
              order: { xs: 2, sm: 3 },
              backgroundColor: '#169D7D',
              boxShadow: 0, // 影を消す
              '&:active': {
                boxShadow: 0, // 影を消す
                transform: 'translateY(2px)', // 2px下にずらす
              },
            }}
            onClick={props.goToday}
          >
            今日
          </Button>
          <Button
            variant="contained"
            sx={{
              borderRadius: '10px 0 0 10px',
              ml: { xs: 0, sm: 2 },
              minWidth: { xs: '44px', sm: '64px' },
              px: { xs: 1, sm: 2 },
              order: { xs: 1, sm: 4 },
              backgroundColor: '#169D7D',
              boxShadow: 0, // 影を消す
              '&:active': {
                boxShadow: 0, // 影を消す
                transform: 'translateY(2px)', // 2px下にずらす
              },
            }}
            onClick={props.goPrev}
          >
            {isMobile ? '前' : `前の${viewUnit}`}
          </Button>
          <Button
            variant="contained"
            sx={{
              borderRadius: '0 10px 10px 0',
              ml: 0.5,
              minWidth: { xs: '44px', sm: '64px' },
              px: { xs: 1, sm: 2 },
              order: { xs: 3, sm: 5 },
              backgroundColor: '#169D7D',
              boxShadow: 0, // 影を消す
              '&:active': {
                boxShadow: 0, // 影を消す
                transform: 'translateY(2px)', // 2px下にずらす
              },
            }}
            onClick={props.goNext}
          >
            {isMobile ? '次' : `次の${viewUnit}`}
          </Button>
          <Button
            variant="contained"
            sx={{
              borderRadius: '10px 0 0 10px',
              ml: { xs: 1, sm: 2 },
              minWidth: { xs: '44px', sm: '64px' },
              px: { xs: 1, sm: 2 },
              order: { xs: 4, sm: 6 },
              backgroundColor: '#79DA77',
              boxShadow: 0, // 影を消す
              '&:active': {
                boxShadow: 0, // 影を消す
                transform: 'translateY(2px)', // 2px下にずらす
              },
            }}
            onClick={props.changeView}
            value={'dayGridMonth'}
            disabled={props.calendarRef.current?.getApi()?.view.type === 'dayGridMonth'}
          >
            {isMobile ? '月' : '月表示'}
          </Button>
          <Button
            variant="contained"
            sx={{
              backgroundColor: '#79DA77',
              boxShadow: 0, // 影を消す
              borderRadius: '0',
              ml: 0.5,
              minWidth: { xs: '44px', sm: '64px' },
              px: { xs: 1, sm: 2 },
              order: { xs: 5, sm: 7 },
              '&:active': {
                boxShadow: 0, // 影を消す
                transform: 'translateY(2px)', // 2px下にずらす
              },
            }}
            onClick={props.changeView}
            value={'timeGridWeek'}
            disabled={props.calendarRef.current?.getApi()?.view.type === 'timeGridWeek'}
          >
            {isMobile ? '週' : '週表示'}
          </Button>
          <Button
            variant="contained"
            sx={{
              borderRadius: '0 10px 10px 0',
              backgroundColor: '#79DA77',
              ml: 0.5,
              minWidth: { xs: '44px', sm: '64px' },
              px: { xs: 1, sm: 2 },
              order: { xs: 6, sm: 8 },
              boxShadow: 0, // 影を消す
              '&:active': {
                boxShadow: 0, // 影を消す
                transform: 'translateY(2px)', // 2px下にずらす
              },
            }}
            onClick={props.changeView}
            value={'timeGridDay'}
            disabled={props.calendarRef.current?.getApi()?.view.type === 'timeGridDay'}
          >
            {isMobile ? '日' : '日表示'}
          </Button>
          <Button
            variant="contained"
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              borderRadius: '10px',
              backgroundColor: '#79DA77',
              boxShadow: 0, // 影を消す
              ml: 2,
              order: 9,
              '&:active': {
                boxShadow: 0, // 影を消す
                transform: 'translateY(2px)', // 2px下にずらす
              },
            }}
            onClick={toggleAllDay}
          >
            {isHideAllDays ? '終日イベントを表示' : '終日イベントを隠す'}
          </Button>
        </Box>
        <Button
          variant="text"
          startIcon={<Avatar src={'./button.search.png'} />}
          sx={{
            ml: { xs: 0, sm: 1 },
            order: { xs: 3, sm: 10 },
            minWidth: { xs: 'auto', sm: '64px' },
            px: { xs: 0.5, sm: 1 },
          }}
          onClick={() => {
            if (isMobile) pushOverlayLayer('search-list')
            setOpenSearchDialog(true)
          }}
        ></Button>
        {/* 検索結果一覧 */}
        <SearchTextProvider>
          <Drawer
            anchor="right"
            open={isOpenSearchDialog}
            onClose={closeSearch}
            slotProps={{
              paper: {
                sx: {
                  width: { xs: '100vw', sm: 'auto' },
                  maxWidth: { xs: '100vw', sm: 'none' },
                  borderRadius: { xs: 0, sm: '12px' },
                  my: { xs: 0, sm: '8px' },
                  mr: { xs: 0, sm: '8px' },
                  height: { xs: '100%', sm: 'calc(100% - 16px)' },
                  backgroundColor: 'transparent',
                  boxShadow: 'none',
                },
              },
            }}
          >
            <Stack direction={'row'} sx={{ overflow: 'hidden', columnGap: 2, position: 'relative', height: '100%' }}>
              <Stack
                direction={'column'}
                spacing={2}
                sx={{
                  m: { xs: 0, sm: 1 },
                  backgroundColor: '#fff',
                  borderRadius: { xs: 0, sm: '12px' },
                  p: 1,
                  width: { xs: '100%', sm: drawerWidth },
                  height: { xs: '100%', sm: 'calc(100% - 16px)' },
                  boxSizing: 'border-box',
                }}
              >
                <Stack direction={'row'} alignItems={'flex-start'} spacing={1}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <SearchBox
                      inputProps={{ sx: { fontSize: '1.5em', height: '2em', mr: -1, pl: '15px' } }}
                      onClickAdditionalProcess={() => setSearchAnimationKey(key => key + 1)}
                    />
                  </Box>
                  {isMobile && (
                    <IconButton aria-label="検索を閉じる" onClick={closeSearch}>
                      <CloseIcon />
                    </IconButton>
                  )}
                </Stack>
                <SearchList animationKey={searchAnimationKey} />
              </Stack>
              {selectedEvent && (
                <Box
                  sx={{
                    position: { xs: 'absolute', sm: 'static' },
                    inset: { xs: 0, sm: 'auto' },
                    zIndex: { xs: 1, sm: 'auto' },
                    display: 'flex',
                  }}
                >
                  <ShowEventData
                    event={selectedEvent}
                    sx={{
                      overflow: 'auto',
                      maxWidth: { xs: 'none', sm: '600px' },
                      width: { xs: '100%', sm: 'auto' },
                      maxHeight: { xs: 'none', sm: '100vh' },
                      borderRadius: { xs: 0, sm: '12px' },
                      my: { xs: 0, sm: '8px' },
                      mr: { xs: 0, sm: '8px' },
                      height: { xs: '100%', sm: 'calc(100% - 16px)' },
                    }}
                  />
                  {isMobile && (
                    <IconButton aria-label="閉じる" onClick={closeSearchDetail} sx={closeButtonSx}>
                      <CloseIcon />
                    </IconButton>
                  )}
                </Box>
              )}
            </Stack>
          </Drawer>
        </SearchTextProvider>
        <Box
          ref={calendarWrapRef}
          onTouchStart={onCalendarTouchStart}
          onTouchMove={onCalendarTouchMove}
          onTouchEnd={onCalendarTouchEnd}
          onTouchCancel={onCalendarTouchCancel}
          sx={{ width: '100%', order: { xs: 6, sm: 11 }, touchAction: { xs: 'pan-y pinch-zoom', sm: 'auto' } }}
        >
          <FullCalendar
            ref={props.calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, integrationPlugIn]}
            initialView="dayGridMonth"
            // customButtons={props.customButtons}
            headerToolbar={{
              left: '',
              center: '',
              right: '',
            }}
            navLinks={true}
            businessHours={true}
            displayEventTime={true}
            fixedWeekCount={false} // 必ず6週表示するかどうか
            dayMaxEventRows={isMobile ? 3 : 5} // 1日にいくつイベント表示するか。contentHeight と一緒に計算する必要あり
            editable={false}
            //events = {(info, succesCallback, failureCallback)=>{}}
            eventSources={props.eventSources}
            eventSourceSuccess={props.eventSourceSuccess}
            eventSourceFailure={error => {
              console.log(error)
            }}
            eventTimeFormat={{
              hour: 'numeric',
              minute: '2-digit',
              meridiem: false,
            }}
            // うごかない？
            selectable={true}
            // select={info => {
            //   alert(info)
            // }}
            eventClick={info => {
              // フリック直後にイベントのタップとして誤判定されないようにする
              if (Date.now() - lastSwipeAtRef.current < 600) return
              props.eventClick(info)
            }}
            eventBorderColor="#169D7D"
            eventBackgroundColor="#169D7D"
            contentHeight={isMobile ? 'calc(100dvh - 148px)' : 'calc(100vh - 110px)'}
            // aspectRatio={1.5} // 変化がない・・・
            scrollTime={'09:00:00'}
          />
        </Box>
      </Box>
      <Drawer
        anchor="right"
        open={props.showEventData != undefined}
        onClose={closeEventDetail}
        slotProps={{
          paper: {
            sx: {
              width: { xs: 'calc(100vw - 16px)', sm: 'auto' },
              maxWidth: '616px',
              borderRadius: '12px',
              my: '8px',
              mr: '8px',
              p: { xs: 0.5, sm: 1 },
              height: 'calc(100% - 16px)',
              overflow: 'hidden',
            },
          },
        }}
      >
        {props.showEventData && (
          <Box sx={{ height: '100%', overflowY: 'auto' }}>
            <ShowEventData event={props.showEventData} sx={{ maxWidth: { xs: 'none', sm: '600px' } }} />
          </Box>
        )}
        {isMobile && props.showEventData && (
          <IconButton aria-label="閉じる" onClick={closeEventDetail} sx={closeButtonSx}>
            <CloseIcon />
          </IconButton>
        )}
      </Drawer>
    </>
  )
}

export default Home
