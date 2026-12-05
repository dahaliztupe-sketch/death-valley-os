// هيكل مؤقت للتحقق من أن الستاك يبني: يعرض التوكنات ومقياس الخط فقط.
const SCALE = [
  ['display', 'text-[32px] leading-[40px]'],
  ['title', 'text-[22px] leading-[30px]'],
  ['heading', 'text-[17px] leading-[26px]'],
  ['body', 'text-[15px] leading-[24px]'],
  ['label', 'text-[13px] leading-[20px]'],
  ['caption', 'text-[11.5px] leading-[16px]'],
] as const;

export default function App() {
  return (
    <main className="min-h-dvh bg-bg p-4 text-text font-sans">
      <h1 className="text-[22px] leading-[30px] font-extrabold text-accent">وادي الموت — تحقق الستاك</h1>
      <p className="mt-2 text-[13px] leading-[20px] text-textdim">توكنات، مقياس خط، وشبكة 4px. لا شاشات بعد.</p>
      <section className="mt-6 grid gap-3">
        {SCALE.map(([name, cls]) => (
          <div key={name} className="rounded-md border border-line bg-surface p-3">
            <span className="text-[11.5px] leading-[16px] text-textdim">{name}</span>
            <p className={`${cls} mt-1`}>وادي الموت: قرار واحد في الشهر.</p>
          </div>
        ))}
      </section>
      <div className="mt-6 flex gap-2">
        <span className="rounded-sm bg-accent px-3 py-2 text-[13px] font-bold text-bg">أساسي</span>
        <span className="rounded-sm border border-warn px-3 py-2 text-[13px] font-bold text-warn">انتبه</span>
        <span className="rounded-sm border border-danger px-3 py-2 text-[13px] font-bold text-danger">خطر</span>
      </div>
    </main>
  );
}
