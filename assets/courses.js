/* 放映室（courses.html）的影片清單。
   ─────────────────────────────────────────────
   新增一支影片：在對應的單元裡加一行
     { unit: '1-3', title: '體積與密度', url: 'https://youtu.be/影片ID' },
   url 貼 YouTube 的分享網址就好（youtu.be/…、youtube.com/watch?v=…、youtube.com/shorts/… 都可以）。
   url 空著 '' 的話，頁面上會顯示「即將上架」。

   CHANNEL：頻道首頁網址（頁面上「到 YouTube 看全部」會連到這裡）。
   PLAYLIST（可選）：每一冊如果有建 YouTube 播放清單，貼上播放清單網址，
   頁面上會多一顆「整冊連續播放」。                                               */
window.SUHAO_COURSES = {
  CHANNEL: '',   // 例如 'https://www.youtube.com/@你的頻道'

  BOOKS: [
    {
      name: '國二上', sub: '第一冊', playlist: '',
      videos: [
        { unit: '1-1', title: '進入實驗室', url: '' },
        { unit: '1-3', title: '體積與密度', url: '' }
      ]
    }
  ]
};
