import { Paper, SxProps, Typography } from '@mui/material'
import { Event } from '../../app/types/event'
import extractURL from '../../util/extractURL'
import linkifyText from '../../util/linkifyText'
import OgImage from '../ogImage'

type Props = {
  event: Event
  sx?: SxProps
}

const formatEventTime = (start: string) => {
  const match = start.match(/T(\d{2}):(\d{2})/)
  if (!match) return start

  const hour = Number(match[1])
  const period = hour < 12 ? '午前' : '午後'
  const hour12 = hour % 12 || 12
  return `${period}${hour12}時${match[2]}分`
}

const ShowEventData: React.FC<Props> = ({ event, sx }) => (
  <Paper
    sx={{
      maxWidth: '600px',
      ...sx,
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
    <OgImage
      siteURL={extractURL(event.description?.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '') ?? '')}
    ></OgImage>
    <div>
      <Typography sx={{ fontWeight: 'bold', fontSize: '1.5em' }}>{event.title || event.summary}</Typography>
    </div>
    <div>
      <Typography sx={{ fontWeight: 'bold' }}>
        📅
        <span style={{ fontWeight: 'normal' }}>{event.start?.replace(/^(\d{4}).*$/, '$1年')}</span>
        <span style={{ fontSize: '1.5em' }}>{event.start?.replace(/^\d{4}-(\d{2})-(\d{2}).*$/, '$1月$2日')}</span>
      </Typography>
    </div>
    <div>
      <Typography sx={{ fontWeight: 'bold' }}>🕐{event.start && formatEventTime(event.start)}</Typography>
    </div>
    <div>
      <Typography sx={{ fontWeight: 'bold' }}>🏢{event.location}</Typography>
    </div>
    {event.location && !event.location.startsWith('http') && (
      <iframe
        src={`https://maps.google.com/maps?q=${encodeURIComponent(event.location)}&output=embed`}
        width="100%"
        height="300"
        style={{ border: 0 }}
        loading="lazy"
      />
    )}
    <div>
      <Typography sx={{ whiteSpace: 'pre-line', marginTop: '10px' }}>
        {/* 改行を反映 */}
        {linkifyText(event.description?.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '') ?? '')}
      </Typography>
    </div>
  </Paper>
)

export default ShowEventData
