import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { CampoCodigo, formatarCodigo } from "./CampoCodigo";

describe("formatarCodigo", () => {
  it("aplica XXXX-XXXX em maiúsculas e descarta caracteres inválidos", () => {
    expect(formatarCodigo("ab12cd34")).toBe("AB12-CD34");
    expect(formatarCodigo("ab-1!2")).toBe("AB12");
    expect(formatarCodigo("abcdefghijk")).toBe("ABCD-EFGH");
  });
});

function Teste() {
  const [valor, setValor] = useState("");
  return <CampoCodigo rotulo="Código" valor={valor} onMudar={setValor} />;
}

describe("CampoCodigo", () => {
  it("digita com máscara e mostra o traço automaticamente", async () => {
    render(<Teste />);
    const campo = screen.getByLabelText("Código");
    await userEvent.type(campo, "k7m2q9xz");
    expect(campo).toHaveValue("K7M2-Q9XZ");
  });
});
