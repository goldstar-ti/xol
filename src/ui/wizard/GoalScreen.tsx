import { useRun } from '../../lib/wizardrun';

export function GoalScreen() {
  const { wizard, choose } = useRun();
  return <section className="xo-wiz-goal">
    <h3>What do you want to do?</h3>
    <p className="wb-intro">Pick the nearest match. You can add any other step later from More steps.</p>
    <div className="xo-wiz-goals">{wizard!.goals.map(g => <button key={g.id} className="wb-btn" onClick={() => choose(g.id)}>{g.text}</button>)}</div>
  </section>;
}
