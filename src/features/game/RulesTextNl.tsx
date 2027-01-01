import React from "react";
import { Typography } from "@mui/material";

/** The stats of the metagame, with their default weight. */
const STATS: [name: string, text: React.ReactNode][] = [
  ["Yasat (+1)", <>Je riep Yasat, ook als je geowned wordt. Roep je in opeenvolgende rondes Yasat, dan groeit je <i>streak</i>.</>],
  ["Langste streak (+2)", "Voor de speler met de langste streak van het spel. Haalt een ander dezelfde streak, dan blijft de bonus bij jou: die ander moet eroverheen."],
  ["Own (+3)", <>Iemand riep Yasat, maar jij had <i>minder</i> punten dan de Yasat-roeper. Je krijgt deze ronde 0 punten.</>],
  ["Owned (−2)", "Je riep Yasat, maar een ander had minder punten. In plaats van 0 krijg je 35 strafpunten."],
  ["Multi-owned (−1)", "Je werd in één ronde door meer dan één speler geowned. Dit komt boven op elke losse Owned."],
  ["Kill (+2)", "Je riep Yasat en een speler kwam boven de 100. Die speler gaat dood (terug naar 0) en jij krijgt een Kill. Dat geldt ook als je geowned wordt, en als je zelf degene bent die doodgaat."],
  ["Double / Multi / Mega / Monster Kill (+5 / +8 / +11 / +14)", "Voor 2, 3, 4 of 5 spelers tegelijk in één ronde."],
  ["Death (−5)", "Je kwam boven de 100. Je begint weer bij 0, maar verliest 5 gewogen punten."],
  ["Nullify 50 (+1) / Nullify 100 (+2)", "Je kwam precies op 50 of 100 uit en gaat terug naar 0."],
  ["Enable 50 (−1) / Enable 100 (−1)", "Je riep Yasat en daardoor kwam een speler precies op 50 of 100 uit. Jij maakte die Nullify mogelijk."],
  ["Lullify (+2)", "Een bijzondere Nullify: je stond op 69 en kwam precies op 100 uit."],
  ["Enable 69 (0)", "Je riep Yasat en bezorgde een ander een Lullify. Dit wordt geteld, maar heeft geen gewicht."],
  ["Contra-own 50 (+2) / Contra-own 100 (+2)", "Een Nullify dankzij een Owned: je stond op 15 of 65 en de 35 strafpunten brachten je precies op 50 of 100. Je krijgt dit boven op de Nullify."],
];

const Part: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <>
    <Typography component="h3" sx={{ fontWeight: 700, mt: 2 }}>
      {title}
    </Typography>
    {children}
  </>
);

/** The Dutch version of RulesText: change them together. */
const RulesTextNl: React.FC = () => (
  <Typography component="div" sx={{ mt: 3, "& p": { my: 1 }, "& ul": { my: 1, pl: 3 } }}>
    <p>
      Yasat is een verbouwde versie van Yaniv (ook bekend als Yusuf, Jhyap,
      Jafar, aa’niv, Minca of Dave), een kaartspel uit het Midden-Oosten. Je
      speelt met een gewoon spel van 52 kaarten, in rondes. In elke ronde wil je
      Yasat roepen met 7 punten of minder in je hand. Je wint de ronde als
      niemand minder punten heeft.
    </p>
    <p>
      Daarnaast heeft Yasat een metaspel, waarin je <i>stats</i> verzamelt die
      elk een eigen waarde hebben. Daar draait het om strategie: zo bouw je een
      voorsprong op.
    </p>

    <h2>Basisregels</h2>
    <Part title="1. Doel van een ronde">
      <p>
        Roep Yasat met 7 punten of minder in je hand, als je denkt dat je de
        minste punten hebt. Dat kan alleen aan het begin van je beurt. Kom je
        tijdens je beurt op 7 of lager, dan wacht je tot je volgende beurt.
      </p>
    </Part>
    <Part title="2. Waarde van de kaarten">
      <p>Door kaarten te ruilen houd je zo weinig mogelijk kaarten en punten over.</p>
      <ul>
        <li>Een aas telt 1 of 11 punten, naar keuze.</li>
        <li>Boer, vrouw en heer tellen elk 10 punten.</li>
        <li>De andere kaarten tellen hun getal.</li>
      </ul>
    </Part>
    <Part title="3. Kaarten combineren">
      <p>Deze combinaties ruil je in één keer voor één kaart:</p>
      <ul>
        <li>Een paar: bijvoorbeeld twee boeren, de kleur maakt niet uit.</li>
        <li>Drie gelijke: bijvoorbeeld drie zevens.</li>
        <li>Vier gelijke: bijvoorbeeld vier tweeën.</li>
        <li>
          Een straat: minstens 3 opeenvolgende kaarten, allemaal rood of
          allemaal zwart. Bijvoorbeeld aas-2-3, 9-10-boer of vrouw-heer-aas.
        </li>
      </ul>
    </Part>
    <Part title="4. Verloop van een ronde">
      <ul>
        <li>De spelers ruilen om de beurt kaarten.</li>
        <li>
          Je gooit altijd eerst weg en pakt daarna pas een kaart. Heb je geen
          combinatie, dan gooi je één kaart weg.
        </li>
        <li>
          Je pakt een kaart van de dichte stapel of van de aflegstapel. Van de
          aflegstapel mag je alleen de laatst weggegooide kaart pakken, of een
          van de kaarten uit de laatst weggegooide combinatie.
        </li>
      </ul>
    </Part>
    <Part title="5. Begin van een ronde">
      <ul>
        <li>Iedereen krijgt 4 kaarten.</li>
        <li>De laatste Yasat-roeper deelt.</li>
        <li>De speler links van de deler begint.</li>
        <li>Na het delen gaat de bovenste kaart van de stapel open op tafel.</li>
      </ul>
    </Part>
    <Part title="6. Yasat roepen">
      <ul>
        <li>Aan het begin van je beurt mag je Yasat roepen met 7 punten of minder.</li>
        <li>Daarna vergelijkt iedereen zijn punten.</li>
        <li>De Yasat-roeper wint als niemand minder punten heeft. Gelijk telt voor de Yasat-roeper.</li>
        <li>Heeft een ander minder punten, dan verliest de Yasat-roeper.</li>
      </ul>
    </Part>
    <Part title="7. Einde van de ronde en punten">
      <ul>
        <li>Je punten tellen door over de rondes. Kom je boven de 100, dan ga je dood en begin je weer bij 0.</li>
        <li>Kom je precies op 50 of 100 uit, dan ga je terug naar 0.</li>
        <li>Een aas telt 1 of 11. Zo kun je precies op 50 of 100 uitkomen.</li>
      </ul>
    </Part>

    <h2>Metaspel en stats</h2>
    <p>
      In het metaspel verzamel je <i>stats</i> met wat er in het spel gebeurt.
      Elke stat heeft een gewicht. Wie de hoogste gewogen score heeft, staat
      voor.
    </p>
    {STATS.map(([name, text]) => (
      <Part key={name} title={name}>
        <p>{text}</p>
      </Part>
    ))}
    <Part title="Gewogen score">
      <p>
        De gewogen score is de som van al je stats, elk keer het gewicht. De
        bonus voor de langste streak telt één keer, hoe lang de streak ook is.
        De gewichten kun je in de scoretracker zelf aanpassen.
      </p>
    </Part>
  </Typography>
);

export default RulesTextNl;
