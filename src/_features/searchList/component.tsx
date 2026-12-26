import { Box, Divider, Paper, Stack, Typography } from '@mui/material'
import React, { useState } from 'react'
import { useSearchListSelectedContext } from '../../_provider/searchListSelectedContext'
import { Event } from '../../app/types/event'

type Props = {
  events: Event[]
}

/**
 * 検索一覧のコンテナ
 * @returns
 */
const SearchListCompornent: React.FC<Props> = React.memo(function SearchBoxInner(_props) {
  const [openSearchDetail, setOpenSearchDeteil] = useState(false)
  const { setSelectedEvent } = useSearchListSelectedContext()

  return (
    <>
      <Box
        sx={{
          maxWidth: { xs: 'none', sm: '600px' },
          width: '100%',
          marginRight: { xs: 0, sm: openSearchDetail ? '600px' : '0' },
          height: { xs: 'auto', sm: '100vh' },
          flex: { xs: 1, sm: 'initial' },
          minHeight: 0,
          overflowY: 'auto',
          backgroundColor: '#fff',
          animation: 'searchListExpand 400ms ease-out both',
          transformOrigin: 'top',
          '@keyframes searchListExpand': {
            from: { opacity: 0, height: 0 },
            to: { opacity: 1, height: '100vh' },
          },
          '@media (prefers-reduced-motion: reduce)': {
            animation: 'none',
          },
        }}
      >
        <Stack direction={'column'} spacing={2}>
          {_props.events?.map((event, index) => (
            <Paper key={index} sx={{ maxWidth: { xs: 'none', sm: '600px' }, borderRadius: '8px', overflow: 'hidden' }}>
              <div
                onClick={() => {
                  setOpenSearchDeteil(true)
                  setSelectedEvent(event)
                }}
              >
                <div>
                  <Typography sx={{ fontWeight: 'bold' }}>{event.summary}</Typography>
                </div>
                <div>
                  <Typography sx={{ whiteSpace: 'pre-line' }}>
                    {event.description?.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')}
                  </Typography>
                </div>
              </div>
              <Divider />
            </Paper>
          ))}
        </Stack>
      </Box>
    </>
  )
})
export default SearchListCompornent
