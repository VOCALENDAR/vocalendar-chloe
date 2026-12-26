import { Box } from '@mui/material'
import React from 'react'

type Props = {
  imageURL: string | undefined
}

/**
 * GpenGraph形式の画像を取得するコンテナ
 * @returns
 */
const OgImageComp: React.FC<Props> = React.memo(function OgImageCompInner(props) {
  return props.imageURL ? (
    <Box
      sx={{
        width: '100%',
        lineHeight: 0,
      }}
    >
      <img src={props.imageURL} alt="" style={{ width: '100%', height: 'auto', display: 'block' }} />
    </Box>
  ) : (
    <></>
  )
})
export default OgImageComp
