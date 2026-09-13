import { CalendarOptions } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import integrationPlugIn from '@fullcalendar/interaction'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import AndroidIcon from '@mui/icons-material/Android'
import AppleIcon from '@mui/icons-material/Apple'
import XIcon from '@mui/icons-material/X'
import { Avatar, Box, Button, Drawer, Menu, MenuItem, Stack, Typography } from '@mui/material'
import { MouseEventHandler, useState } from 'react'
import SearchBox from '../../_features/searchBox'
import SearchList from '../../_features/searchList'
import ShowEventData from '../../_features/showEventData'
import { useSearchListSelectedContext } from '../../_provider/searchListSelectedContext'
import { SearchTextProvider } from '../../_provider/searchTextContext'
import { Event } from '../types/event'
import './fullcalendar.css'

type Props = {
  calendarRef: React.RefObject<FullCalendar>
  goNext: MouseEventHandler<HTMLButtonElement>
  goPrev: MouseEventHandler<HTMLButtonElement>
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
  return (
    <>
      <Box className="vocalendar-main">
        <Button
          variant="text"
          startIcon={<Avatar src={'./logo.vocalendar.png'} />}
          onClick={e => setMenuAnchor(e.currentTarget)}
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
          sx={{ fontWeight: 'bold', fontSize: '1.7em', display: 'inline-block', verticalAlign: '-6px', width: '280px' }}
        >
          {props.calendarTitle}
        </Typography>
        <Button
          variant="contained"
          sx={{
            borderRadius: '10px',
            ml: 2,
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
            ml: 2,
            backgroundColor: '#169D7D',
            boxShadow: 0, // 影を消す
            '&:active': {
              boxShadow: 0, // 影を消す
              transform: 'translateY(2px)', // 2px下にずらす
            },
          }}
          onClick={props.goPrev}
        >
          前の
          {(() => {
            const type = props.calendarRef.current?.getApi()?.view.type
            return type == 'dayGridMonth' ? '月' : type == 'timeGridWeek' ? '週' : '日'
          })()}
        </Button>
        <Button
          variant="contained"
          sx={{
            borderRadius: '0 10px 10px 0',
            ml: 0.5,
            backgroundColor: '#169D7D',
            boxShadow: 0, // 影を消す
            '&:active': {
              boxShadow: 0, // 影を消す
              transform: 'translateY(2px)', // 2px下にずらす
            },
          }}
          onClick={props.goNext}
        >
          次の
          {(() => {
            const type = props.calendarRef.current?.getApi()?.view.type
            return type == 'dayGridMonth' ? '月' : type == 'timeGridWeek' ? '週' : '日'
          })()}
        </Button>
        <Button
          variant="contained"
          sx={{
            borderRadius: '10px 0 0 10px',
            ml: 2,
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
          月表示
        </Button>
        <Button
          variant="contained"
          sx={{
            backgroundColor: '#79DA77',
            boxShadow: 0, // 影を消す
            borderRadius: '0',
            ml: 0.5,
            '&:active': {
              boxShadow: 0, // 影を消す
              transform: 'translateY(2px)', // 2px下にずらす
            },
          }}
          onClick={props.changeView}
          value={'timeGridWeek'}
          disabled={props.calendarRef.current?.getApi()?.view.type === 'timeGridWeek'}
        >
          週表示
        </Button>
        <Button
          variant="contained"
          sx={{
            borderRadius: '0 10px 10px 0',
            backgroundColor: '#79DA77',
            ml: 0.5,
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
          日表示
        </Button>
        <Button
          variant="contained"
          sx={{
            borderRadius: '10px',
            backgroundColor: '#79DA77',
            boxShadow: 0, // 影を消す
            ml: 2,
            '&:active': {
              boxShadow: 0, // 影を消す
              transform: 'translateY(2px)', // 2px下にずらす
            },
          }}
          onClick={event => {
            props.toggleShowDayEvent(event)
            setHideAllDays(!isHideAllDays)
          }}
        >
          {isHideAllDays ? '終日イベントを表示' : '終日イベントを隠す'}
        </Button>
        <Button
          variant="text"
          startIcon={<Avatar src={'./button.search.png'} />}
          sx={{ ml: 1 }}
          onClick={() => setOpenSearchDialog(true)}
        ></Button>
        {/* 検索結果一覧 */}
        <SearchTextProvider>
          <Drawer
            anchor="right"
            open={isOpenSearchDialog}
            onClose={() => {
              setOpenSearchDialog(false)
              setSelectedEvent(undefined)
            }}
            sx={{ width: `${drawerWidth}px` }}
            slotProps={{
              paper: {
                sx: {
                  borderRadius: '12px',
                  my: '8px',
                  mr: '8px',
                  height: 'calc(100% - 16px)',
                  backgroundColor: 'transparent',
                  boxShadow: 'none',
                },
              },
            }}
          >
            <Stack direction={'row'} sx={{ overflow: 'hidden', columnGap: 2 }}>
              <Stack
                direction={'column'}
                spacing={2}
                sx={{
                  m: 1,
                  backgroundColor: '#fff',
                  borderRadius: '12px',
                  p: 1,
                  width: `${drawerWidth}px`,
                  height: 'calc(100% - 16px)',
                }}
              >
                <SearchBox
                  inputProps={{ sx: { fontSize: '1.5em', height: '2em', mr: -1, pl: '15px' } }}
                  onClickAdditionalProcess={() => setSearchAnimationKey(key => key + 1)}
                />
                <SearchList animationKey={searchAnimationKey} />
              </Stack>
              {selectedEvent && (
                <ShowEventData
                  event={selectedEvent}
                  sx={{
                    overflow: 'auto',
                    maxHeight: '100vh',
                    borderRadius: '12px',
                    my: '8px',
                    mr: '8px',
                    p: 1,
                    height: 'calc(100% - 16px)',
                  }}
                />
              )}
            </Stack>
          </Drawer>
        </SearchTextProvider>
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
          dayMaxEventRows={5} // 1日にいくつイベント表示するか。contentHeight と一緒に計算する必要あり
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
          eventClick={props.eventClick}
          eventBorderColor="#169D7D"
          eventBackgroundColor="#169D7D"
          contentHeight={'calc(100vh - 110px)'}
          // aspectRatio={1.5} // 変化がない・・・
        />
      </Box>
      <Drawer
        anchor="right"
        open={props.showEventData != undefined}
        onClose={(_event, _reason) => {
          props.setShowEventData(undefined)
        }}
        sx={{ width: `${drawerWidth}px` }}
        slotProps={{ paper: { sx: { borderRadius: '12px', my: '8px', mr: '8px', p: 1, height: 'calc(100% - 16px)' } } }}
      >
        {props.showEventData && <ShowEventData event={props.showEventData} />}
      </Drawer>
    </>
  )
}

export default Home
