import { describe, expect, it } from "vitest";
import { buscarAulaSobreposta, horariosSobrepostos, verificarDrop, type Aula } from "./tipos";

// Blocos de 50 e 45 minutos que se sobrepõem sem ser a mesma célula da grade.
const BLOCO_50 = { inicio: "07:40", fim: "08:30" };
const BLOCO_45 = { inicio: "07:50", fim: "08:35" };
const BLOCO_SEGUINTE = { inicio: "08:30", fim: "09:20" };

const aula = (id: string, horario: { inicio: string; fim: string }, dia: Aula["dia"] = "segunda"): Aula => ({
  id,
  disciplinaId: `d-${id}`,
  salaId: "s1",
  dia,
  ...horario,
  disciplina: `Disciplina ${id}`,
  professor: "Professor",
  sala: "Sala",
});

describe("sobreposição de horários", () => {
  it("considera sobrepostos blocos de 45 e 50 minutos que se cruzam", () => {
    expect(horariosSobrepostos(BLOCO_50, BLOCO_45)).toBe(true);
    expect(horariosSobrepostos(BLOCO_45, BLOCO_50)).toBe(true);
  });

  it("não considera sobrepostos blocos apenas encostados", () => {
    expect(horariosSobrepostos(BLOCO_50, BLOCO_SEGUINTE)).toBe(false);
  });

  it("encontra a aula sobreposta no mesmo dia, ignorando a aula informada", () => {
    const aulas = [aula("a", BLOCO_50), aula("b", BLOCO_45, "terca")];
    expect(buscarAulaSobreposta(aulas, "segunda", BLOCO_45)?.id).toBe("a");
    expect(buscarAulaSobreposta(aulas, "segunda", BLOCO_45, "a")).toBeUndefined();
    expect(buscarAulaSobreposta(aulas, "segunda", BLOCO_SEGUINTE)).toBeUndefined();
  });
});

describe("verificarDrop com blocos de durações diferentes", () => {
  const aulas = [aula("a", BLOCO_50), aula("b", BLOCO_SEGUINTE)];

  it("recusa nova aula em bloco que se sobrepõe a uma aula de outra linha", () => {
    expect(verificarDrop(aulas, { id: "nova" }, "segunda", BLOCO_45)).toBe("ocupada");
  });

  it("recusa mover uma aula para bloco sobreposto a outra aula", () => {
    // "b" (08:30-09:20) para 07:50-08:35 cruza "a" (07:40-08:30).
    expect(verificarDrop(aulas, { id: "d-b", aulaId: "b" }, "segunda", BLOCO_45)).toBe("ocupada");
  });

  it("permite mover a própria aula para um bloco que só se sobrepõe a ela mesma", () => {
    const soA = [aula("a", BLOCO_50)];
    expect(verificarDrop(soA, { id: "d-a", aulaId: "a" }, "segunda", BLOCO_45)).toBe("mover");
  });

  it("aceita bloco livre em outro dia", () => {
    expect(verificarDrop(aulas, { id: "nova" }, "terca", BLOCO_45)).toBe("nova");
  });
});
