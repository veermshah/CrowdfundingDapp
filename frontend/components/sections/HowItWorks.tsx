import { Face, MARKS, type MarkName } from "../ui/Mark";

const steps = [
  {
    title: "Create a campaign",
    description: "Set a title, a goal and a deadline. They are stored in the contract and cannot be edited later.",
    cast: ["house"] as const,
  },
  {
    title: "Backers send ETH",
    description: "Anyone with a wallet can contribute until the deadline. The money goes to the contract, not to the creator.",
    cast: Object.keys(MARKS) as MarkName[],
  },
];

const endings = [
  {
    world: "world-orange",
    title: "Goal met: the creator gets paid",
    description: "As soon as the goal is reached, the creator can withdraw everything raised.",
    call: "withdrawFunds",
    code: 'require(\n  campaign.raised >= campaign.goalAmount,\n  "Goal not reached"\n);',
    cast: ["house"] as const,
  },
  {
    world: "world-cobalt",
    title: "Goal missed: every backer gets paid back",
    description: "If the deadline passes short of the goal, each backer can take back exactly what they put in.",
    call: "refund",
    code: 'require(\n  campaign.raised < campaign.goalAmount,\n  "Goal was reached, no refund"\n);',
    cast: Object.keys(MARKS) as MarkName[],
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works">
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-8 sm:pt-16">
        <h1 className="max-w-[13em] text-4xl sm:text-6xl">The contract holds the money until the goal decides</h1>

        <ol className="mt-12 grid gap-10 md:grid-cols-2 md:gap-6">
          {steps.map((step, i) => (
            <li key={step.title} className="flex flex-col">
              <div className="mt-auto flex items-end justify-start gap-3 px-6">
                {step.cast.map((name) => (
                  <Face key={name} name={name} size={name === "house" ? 110 : 60} className="max-w-full min-w-0 shrink!" />
                ))}
              </div>
              <div className="world-cobalt p-6 sm:min-h-48">
                <h2 className="text-2xl">
                  {i + 1}. {step.title}
                </h2>
                <p className="mt-3 max-w-md text-lg">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="mt-16 text-3xl sm:text-4xl">3. One line of code picks the ending</h2>
      </div>

      <div className="mt-8 grid border-t-[6px] border-(--cobalt) md:grid-cols-2">
        {endings.map((e) => (
          <div key={e.call} className={`${e.world} flex min-w-0 flex-col`}>
            <div className="flex-1 px-4 pt-10 sm:px-8 lg:px-12">
              <h3 className="max-w-[13em] text-2xl sm:text-3xl">{e.title}</h3>
              <p className="mt-4 max-w-md text-lg">{e.description}</p>
              <p className="mt-8 font-mono text-sm">{e.call}()</p>
              <pre className={`${e.world === "world-orange" ? "world-cobalt" : "world-orange"} mt-2 overflow-x-auto p-4 font-mono text-[0.68rem] leading-relaxed sm:p-5 sm:text-sm`}>
                <code>{e.code}</code>
              </pre>
            </div>
            <div className="mt-12 flex items-end gap-4 px-4 sm:px-8 lg:px-12">
              {e.cast.map((name) => (
                <Face key={name} name={name} happy size={name === "house" ? 130 : 64} className="min-w-0 shrink!" />
              ))}
            </div>
            <div className="h-6 bg-ink" />
          </div>
        ))}
      </div>
    </section>
  );
}
