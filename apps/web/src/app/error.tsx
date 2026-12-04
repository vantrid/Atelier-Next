'use client';

export default function ErrorPage({ reset }: {reset: () => void}) {
  return <main className="screen-message"><p className="brand-kicker">ATELIER AI</p><h1>Không tải được trang</h1><p>Vui lòng thử kết nối lại.</p><button className="button" onClick={reset}>Thử lại</button></main>;
}
