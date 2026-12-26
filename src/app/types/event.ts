export type Event = {
  summary: string
  title: string
  description: string
  location: string
  start: string
  end?: string
  allDay?: boolean
  // 検索一覧経由ではAPIの生データがそのまま渡ってくる
  start_datetime?: string
  end_datetime?: string
  allday?: boolean
}
