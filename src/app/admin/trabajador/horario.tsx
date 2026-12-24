"use client";

import { useState } from "react";
import { Moon } from "lucide-react";
import { Etiqueta } from "@/components/ui";
import { areaDe, esDoble, tramosDe, esNocturno, minutosTurno, type Estado } from "@/lib/prototipo/tienda";
import { diaCorto, duracion, fechaDe, hora, lunesDe, momento, numDia, semanaDe, sumaDias } from "@/lib/prototipo/tiempo";
import { Semanas } from "./historial";
import { H1 } from "./piezas";

export function Horario({ e }: { e: Estado }) {
  const hoy = fechaDe(e.ahora), actual = lunesDe(hoy);
  const semanas = Object.keys(e.horarios[e.yo]).filter((l) => e.horarios[e.yo][l].dias).sort();
  const siguiente = sumaDias(actual, 7), ultima = (semanas.at(-1) ?? "") > siguiente ? semanas.at(-1)! : siguiente;
  const [lunes, setLunes] = useState(actual);
  const s = e.horarios[e.yo][lunes];
  return (
    <>
      <h1 className={H1}>Mi horario</h1>
      <Semanas lunes={lunes} cambiar={setLunes} desde={semanas[0] ?? actual} hasta={ultima} />
      {s?.dias ? (
        <>
          <p className="text-neutral-400">{lunes < actual ? "Semana pasada, " : ""}{duracion(s.dias.reduce((t, d) => t + minutosTurno(d), 0))} de trabajo</p>
          <ul className="flex flex-col gap-2">
            {semanaDe(lunes).map((f, i) => {
              const t = s.dias![i];
              return (
                <li key={f} className={`flex items-center gap-4 rounded-2xl border p-4 ${f === hoy ? "border-emerald-400 bg-emerald-400/10" : "border-white/10"}`}>
                  <p className="w-10 shrink-0 text-center"><span className="block text-sm text-neutral-400">{diaCorto(f)}</span><span className="text-xl font-semibold">{numDia(f)}</span></p>
                  <div className="flex-1">{t ? <>{tramosDe(t).map((x) => <p key={x.ini} className="font-semibold tabular-nums">{hora(x.ini)} a {hora(x.fin)}{x.area && <span className="ml-2 text-sm font-normal text-neutral-400">{areaDe(e, x.area)}</span>}{x.funcion && <span className="block text-sm font-normal text-emerald-300">Te toca: {x.funcion}</span>}</p>)}<p className="text-sm text-neutral-400">{esDoble(t) && "Doble turno, "}{t.lugar}</p>{esNocturno(t) && <p className="flex items-center gap-1.5 text-sm text-indigo-300"><Moon size={14} aria-hidden /> Nocturno, sales el {diaCorto(sumaDias(f, 1)).toLowerCase()} {numDia(sumaDias(f, 1))}</p>}</> : <p className="text-neutral-400">Descansas</p>}</div>
                  {f === hoy && <Etiqueta color="verde">Hoy</Etiqueta>}
                </li>
              );
            })}
          </ul>
          {s.actualizado !== undefined && <p className="text-sm text-neutral-400">Publicado por RH el {momento(s.actualizado)}</p>}
        </>
      ) : <p className="rounded-2xl border border-white/10 p-6 text-center text-neutral-400">RH aún no publica tu horario de esta semana. Te avisaremos cuando esté.</p>}
    </>
  );
}
