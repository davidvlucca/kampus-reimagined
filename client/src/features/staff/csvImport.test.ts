import { describe, expect, it } from "vitest";
import { readImport } from "./csvImport.ts";

const COHORT = "7986c509-4171-4a90-bd63-5d6bad8059e5";

describe("Import CSV", () => {
  it("lê vírgulas, ponto e vírgula, aspas e linhas vazias", () => {
    const quoted = readImport('"Ana, Maria","Silva ""Sil""",ana@example.com,Welcome2026\r\n\r\n', COHORT);
    expect(quoted.map((r) => [r.firstName, r.lastName, r.error])).toEqual([["Ana, Maria", 'Silva "Sil"', null]]);
    const semicolons = readImport("Ana;Silva;ana@example.com;Welcome2026", COHORT);
    expect(semicolons).toMatchObject([{ firstName: "Ana", lastName: "Silva", email: "ana@example.com", error: null }]);
  });

  it("salta o cabeçalho, valida com o Zod da API e apanha emails repetidos", () => {
    const rows = readImport(
      [
        "First name,Last name,Email,Password",
        "Ana,Silva,Ana.Silva@Example.com,Welcome2026",
        "Rui,Costa,not-an-email,Welcome2026",
        "Eva,Lopes,ana.silva@example.com,Welcome2026",
        "Só,Três,colunas@example.com",
        "Tó,Zé,to@example.com,short",
      ].join("\n"),
      COHORT,
    );
    expect(rows.map((r) => [r.line, r.error])).toEqual([
      [2, null],
      [3, "Email: Enter a valid email"],
      [4, "Email: Already in this file"],
      [5, "Needs 4 columns: first name, last name, email, password"],
      [6, "Password: At least 8 characters"],
    ]);
    // O email vai em minúsculas, como a API o guarda.
    expect(rows[0]!.input).toEqual({ firstName: "Ana", lastName: "Silva", email: "ana.silva@example.com", password: "Welcome2026", cohortId: COHORT });
  });

  it("uma coluna a mais é erro (uma vírgula na password cortava-a); entre aspas passa", () => {
    const rows = readImport(['Ana,Silva,ana@example.com,Welcome1,2026', 'Rui,Costa,rui@example.com,"Welcome1,2026"', "Eva,Lopes,eva@example.com,Welcome2026,"].join("\n"), COHORT);
    expect(rows.map((r) => [r.error, r.input?.password])).toEqual([
      ["Too many columns: put a password with a comma in quotes", undefined],
      [null, "Welcome1,2026"],
      // Um separador a mais no fim da linha não é uma coluna.
      [null, "Welcome2026"],
    ]);
  });

  it("um cabeçalho com \"E-mail\" também se salta", () => {
    expect(readImport("First name;Last name;E-mail;Password\nAna;Silva;ana@example.com;Welcome2026", COHORT).map((r) => [r.line, r.error])).toEqual([[2, null]]);
  });

  it("o número da linha é o do ficheiro, mesmo com linhas em branco pelo meio", () => {
    const text = ["", "First name,Last name,Email,Password", "", "Ana,Silva,ana@example.com,Welcome2026", "", "", "Rui,Costa,not-an-email,Welcome2026"].join("\n");
    expect(readImport(text, COHORT).map((r) => [r.line, r.error])).toEqual([
      [4, null],
      [7, "Email: Enter a valid email"],
    ]);
  });
});
