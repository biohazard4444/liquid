export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <div className="text-center">
        <h1 className="text-display-responsive text-ink">404</h1>
        <p className="mt-4 text-body text-ink-light">Страница не найдена</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href="/"
            className="inline-flex items-center rounded-pill bg-white px-6 py-3 text-caption uppercase text-ink shadow-[0_2px_10px_rgba(0,0,0,0.08)] transition-all duration-300 hover:bg-gray-50 hover:border-gray-400 hover:shadow-[0_4px_16px_rgba(0,0,0,0.1)] hover:scale-[1.02] active:scale-95"
          >
            На главную
          </a>
          <a
            href="/checkout"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-caption uppercase text-white  shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
          >
            Рассчитать стоимость
          </a>
        </div>
      </div>
    </div>
  );
}
