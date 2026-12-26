import { Box, Link, Paper, SxProps, Typography } from '@mui/material'
import { Event } from '../../app/types/event'
import extractURL from '../../util/extractURL'
import linkifyText from '../../util/linkifyText'
import OgImage from '../ogImage'

type Props = {
  event: Event
  sx?: SxProps
}

type DateParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

// イベントの日時は日本時間で表示する
const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hourCycle: 'h23',
})

const parseDate = (value?: string): Date | null => {
  if (!value) return null
  const date = new Date(value)
  return isNaN(date.getTime()) ? null : date
}

const getDateParts = (date: Date): DateParts => {
  const parts = dateTimeFormatter.formatToParts(date)
  const valueOf = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(part => part.type === type)?.value ?? 0)
  return {
    year: valueOf('year'),
    month: valueOf('month'),
    day: valueOf('day'),
    hour: valueOf('hour') % 24,
    minute: valueOf('minute'),
  }
}

const formatDate = (parts: DateParts) => `${parts.year}年 ${parts.month}月${parts.day}日`

const formatTime = (parts: DateParts) => {
  const period = parts.hour < 12 ? '午前' : '午後'
  const hour12 = parts.hour % 12 || 12
  return `${period}${hour12}時${String(parts.minute).padStart(2, '0')}分`
}

const isSameDate = (a: DateParts, b: DateParts) => a.year === b.year && a.month === b.month && a.day === b.day

const MetaRow: React.FC<{ icon: string; children: React.ReactNode }> = ({ icon, children }) => (
  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
    <Typography component="span" sx={{ fontSize: '1.2rem', lineHeight: 1.4, flexShrink: 0 }}>
      {icon}
    </Typography>
    <Typography component="span" sx={{ fontWeight: 'bold', lineHeight: 1.4, wordBreak: 'break-word', flex: 1 }}>
      {children}
    </Typography>
  </Box>
)

const ShowEventData: React.FC<Props> = ({ event, sx }) => {
  // カレンダークリック経由は start / end、検索一覧経由はAPIの生データ start_datetime / end_datetime が来る
  const startDate = parseDate(event.start || event.start_datetime)
  const endDate = parseDate(event.end || event.end_datetime)
  const isAllDay = event.allDay ?? event.allday ?? false

  const startParts = startDate ? getDateParts(startDate) : null
  const endParts = endDate ? getDateParts(endDate) : null

  // 終日イベントの終了日時は翌日0時（排他的）で来る場合があるため、表示上の終了日は前日に戻す
  const allDayEndParts =
    isAllDay && startDate && endDate && endParts && endParts.hour === 0 && endParts.minute === 0 && endDate > startDate
      ? getDateParts(new Date(endDate.getTime() - 24 * 60 * 60 * 1000))
      : endParts
  const showDateRange = !!(startParts && allDayEndParts && isAllDay && !isSameDate(startParts, allDayEndParts))

  const titleText = event.title || event.summary || ''
  const descriptionText = event.description?.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '') ?? ''
  const locationText = event.location?.trim() ?? ''
  const isLocationUrl = locationText.startsWith('http://') || locationText.startsWith('https://')
  const showMap = !!locationText && !isLocationUrl

  const timeText = !startParts
    ? ''
    : isAllDay
      ? '終日'
      : endParts && endDate && startDate && endDate > startDate
        ? isSameDate(startParts, endParts)
          ? `${formatTime(startParts)} - ${formatTime(endParts)}`
          : `${formatDate(startParts)} ${formatTime(startParts)} - ${formatDate(endParts)} ${formatTime(endParts)}`
        : formatTime(startParts)

  return (
    <Paper
      sx={{
        maxWidth: '600px',
        overflow: 'hidden',
        borderRadius: '12px',
        ...sx,
        // 画像・地図をカードの左右いっぱいに表示するため、カード自体の余白は持たない
        p: 0,
        animation: 'showEventDataFadeIn 400ms ease-out both',
        '@keyframes showEventDataFadeIn': {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
        '@media (prefers-reduced-motion: reduce)': {
          animation: 'none',
        },
      }}
    >
      <OgImage siteURL={extractURL(descriptionText)} />
      <Box
        sx={{ p: { xs: '16px 16px 12px', sm: '20px 24px 16px' }, display: 'flex', flexDirection: 'column', gap: 1.25 }}
      >
        {titleText && (
          <Typography
            sx={{
              fontWeight: 'bold',
              fontSize: { xs: '1.25rem', sm: '1.4rem' },
              lineHeight: 1.35,
              wordBreak: 'break-word',
              mb: 1,
            }}
          >
            {titleText}
          </Typography>
        )}
        {startParts && (
          <MetaRow icon="📅">
            <span style={{ fontWeight: 'normal' }}>{startParts.year}年 </span>
            <span style={{ fontSize: '1.25rem' }}>
              {startParts.month}月{startParts.day}日
            </span>
            {showDateRange && allDayEndParts && <span> - {formatDate(allDayEndParts)}</span>}
          </MetaRow>
        )}
        {timeText && <MetaRow icon="🕐">{timeText}</MetaRow>}
        {locationText && (
          <MetaRow icon="🏠">
            {isLocationUrl ? (
              <Link href={locationText} target="_blank" rel="noopener noreferrer">
                {locationText}
              </Link>
            ) : (
              locationText
            )}
          </MetaRow>
        )}
      </Box>
      {showMap && (
        <Box sx={{ width: '100%', height: { xs: '240px', sm: '320px' } }}>
          <iframe
            src={`https://maps.google.com/maps?q=${encodeURIComponent(locationText)}&output=embed`}
            width="100%"
            height="100%"
            style={{ border: 0, display: 'block' }}
            loading="lazy"
            title={`${locationText}の地図`}
          />
        </Box>
      )}
      {descriptionText.trim() && (
        <Box sx={{ px: { xs: '16px', sm: '24px' }, pb: '20px', pt: showMap ? '16px' : 0 }}>
          <Typography sx={{ whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
            {/* 改行を反映 */}
            {linkifyText(descriptionText)}
          </Typography>
        </Box>
      )}
    </Paper>
  )
}

export default ShowEventData
