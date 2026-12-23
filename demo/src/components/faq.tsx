import { Icon } from './ui/icon';

const questions = [
  ['当日券はありますか？', '空きがある時間は、会場の受付で買えます。混みやすい土日の午後は、先に予約しておくと待たずに入れます。'],
  ['予約した時間に遅れたら？', '予約した時間から1時間以内なら、そのまま入れます。過ぎたときは、次に空きのある時間に案内します。'],
  ['このページで本当に予約できますか？', 'できません。展覧会と会場は架空です。入力した内容は、送信も保存もされません。'],
];

export function Faq() {
  return (
    <section aria-labelledby="faq-title" className="mt-16 grid gap-x-10 gap-y-3 lg:grid-cols-[400px_1fr]">
      <h2 id="faq-title" className="text-xl font-bold">よくある質問</h2>
      <div className="border-b border-line">
        {questions.map(([question, answer]) => (
          <details key={question} name="faq" className="group/faq border-t border-line">
            <summary className="flex min-h-13 list-none items-center justify-between gap-4 font-medium hover:text-accent [&::-webkit-details-marker]:hidden">
              {question}<Icon name="down" className="shrink-0 text-muted group-open/faq:rotate-180" />
            </summary>
            <p className="max-w-[44em] pb-4">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
