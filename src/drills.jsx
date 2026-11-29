import React, { useEffect, useState } from "react";

// A tiny spaced-repetition drill deck. Everything runs in the browser and is
// saved to localStorage, so drills keep working with no network at all.
const DECKS = {
  immunisation: {
    title: "Immunisation schedule",
    cards: [
      ["When is the first dose of BCG given?", "At birth, along with OPV-0 and Hepatitis B where included."],
      ["Which vaccines are given at 6 weeks?", "OPV-1, DPT-1, Hepatitis B-1, Rotavirus-1, fIPV-1, PCV-1."],
      ["When is measles-rubella (MR) given?", "MR-1 at 9 completed months, MR-2 at 16-24 months."],
    ],
  },
  anc: {
    title: "ANC (Antenatal care)",
    cards: [
      ["How many ANC contacts are recommended?", "Four or more ANC contacts: first as early as possible, then in the 2nd, 3rd and 8th month."],
      ["What is given along with iron and folic acid tablets?", "Calcium tablets, and IFA with albendazole in the 2nd trimester per protocol."],
    ],
  },
  nutrition: {
    title: "Nutrition counselling",
    cards: [
      ["How long should exclusive breastfeeding continue?", "For the first six months, with no other food or water."],
      ["What is the danger sign that a child needs urgent referral?", "Inability to drink or breastfeed, convulsions, lethargy, or persistent vomiting."],
    ],
  },
};

const today = () => new Date().toISOString().slice(0, 10);

export function Drills() {
  const [state, setState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ad-drills")) || {};
    } catch {
      return {};
    }
  });
  const [flipped, setFlipped] = useState({});

  useEffect(() => {
    localStorage.setItem("ad-drills", JSON.stringify(state));
  }, [state]);

  function mark(deckKey, i, known) {
    setState((s) => {
      const key = `${deckKey}:${i}`;
      return { ...s, [key]: { last: today(), known } };
    });
  }

  return (
    <main className="drills">
      {Object.entries(DECKS).map(([key, deck]) => (
        <section key={key} className="deck">
          <h2>{deck.title}</h2>
          {deck.cards.map(([q, a], i) => {
            const id = `${key}:${i}`;
            const rec = state[id];
            const open = flipped[id];
            return (
              <article key={id} className={"card" + (rec?.known ? " known" : "")}>
                <p className="q">{q}</p>
                {open ? (
                  <>
                    <p className="a">{a}</p>
                    <div className="actions">
                      <button onClick={() => mark(key, i, true)}>Got it</button>
                      <button onClick={() => mark(key, i, false)}>Review again</button>
                    </div>
                  </>
                ) : (
                  <button onClick={() => setFlipped((f) => ({ ...f, [id]: true }))}>Show answer</button>
                )}
                {rec && <p className="rec">{rec.known ? "Marked known" : "Needs review"} · {rec.last}</p>}
              </article>
            );
          })}
        </section>
      ))}
      <p className="footnote">Progress is saved on this device only. No network needed for drills.</p>
    </main>
  );
}
