import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TelaAlocacao } from "./alocacao";
import { validar } from "./integracao";
import { DISCIPLINE_DND_MIME } from "./drag-and-drop";
import type { Aula, Grade } from "./tipos";

vi.mock("./integracao", async (importOriginal) => ({
  ...await importOriginal<typeof import("./integracao")>(),
  validar: vi.fn(),
}));

// A grade lista blocos de 50 e 45 minutos intercalados; 07:40-08:30 e
// 07:50-08:35 são linhas diferentes, mas o horário se sobrepõe.
const bloco50 = { id: 1, inicio: "07:40", fim: "08:30" };
const bloco45 = { id: 2, inicio: "07:50", fim: "08:35" };
const grade: Grade = {
  id: "g", quadroId: 40, turmaId: 10, versao: 1, dataCriacao: "2026-01-01",
  curso: "ADS", periodoLetivo: "2026", blocos: [bloco50, bloco45],
  horarios: [{ inicio: "07:40", fim: "08:30" }, { inicio: "07:50", fim: "08:35" }],
  intervalos: [], disciplinaIds: ["1"], salaIds: ["8"], aulas: [],
};
const disciplinas = [{
  id: "1", disciplina: "Banco", professor: "Ana", sala: "",
  professores: [{ id: 11, nome: "Ana" }],
}];
const salas = [{ id: "8", nome: "Sala A", capacidade: 30, recursos: [] }];
const aulaNo50: Aula = {
  id: "21", dia: "segunda", inicio: "07:40", fim: "08:30", disciplinaId: "1",
  disciplina: "Banco", salaId: "8", sala: "Sala A", professorId: 11, professor: "Ana",
};

function soltarNaLinha(indiceLinha: number, coluna: number) {
  const linha = within(screen.getByRole("table")).getAllByRole("row")[indiceLinha];
  const celula = within(linha).getAllByRole("cell")[coluna + 1];
  fireEvent.drop(celula, {
    dataTransfer: { getData: (tipo: string) => tipo === DISCIPLINE_DND_MIME ? JSON.stringify({ id: "1" }) : "" },
  });
}

describe("blocos de durações diferentes na grade", () => {
  beforeEach(() => vi.mocked(validar).mockReset().mockResolvedValue({ valido: true, mensagem: "OK", sugestoes: [] }));

  it("bloqueia soltar em uma linha cujo horário se sobrepõe a uma aula de outra linha", () => {
    render(<TelaAlocacao grades={[{ ...grade, aulas: [aulaNo50] }]} gradeInicialId="g"
      disciplinas={disciplinas} salas={salas} salvarAlocacao={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));

    // Linha 2 = 07:50-08:35; coluna 0 = segunda.
    soltarNaLinha(2, 0);

    expect(screen.getByText("Esse horário se sobrepõe a Banco (07:40 - 08:30)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirmar" })).not.toBeInTheDocument();
    expect(validar).not.toHaveBeenCalled();
  });
});
