export function createCodeLock() {
  return {
    render(puzzle, { onSolve, onClose }) {
      const panel = document.createElement("div");
      panel.className = "puzzle-form";

      const prompt = document.createElement("p");
      prompt.className = "puzzle-prompt";
      prompt.textContent = puzzle.prompt;
      const dials = document.createElement("div");
      dials.className = "dial-group";
      const values = Array.from({ length: puzzle.answer.length }, () => 0);

      const feedback = document.createElement("p");
      feedback.className = "puzzle-feedback";
      feedback.setAttribute("role", "status");

      const updateDial = (index, direction, digit) => {
        values[index] = (values[index] + direction + 10) % 10;
        digit.textContent = String(values[index]);
      };

      for (let index = 0; index < puzzle.answer.length; index += 1) {
        const dial = document.createElement("div");
        dial.className = "dial";

        const up = document.createElement("button");
        up.className = "dial-step";
        up.type = "button";
        up.tabIndex = -1;
        up.setAttribute("aria-label", `桁${index + 1}を1つ増やす`);
        up.textContent = "▲";

        const digit = document.createElement("span");
        digit.className = "dial-digit";
        digit.textContent = "0";
        digit.setAttribute("aria-live", "polite");

        const down = document.createElement("button");
        down.className = "dial-step";
        down.type = "button";
        down.tabIndex = -1;
        down.setAttribute("aria-label", `桁${index + 1}を1つ減らす`);
        down.textContent = "▼";

        up.addEventListener("click", () => updateDial(index, 1, digit));
        down.addEventListener("click", () => updateDial(index, -1, digit));
        dial.append(up, digit, down);
        dials.append(dial);
      }

      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const submit = document.createElement("button");
      submit.className = "button button-primary";
      submit.type = "button";
      submit.tabIndex = -1;
      submit.textContent = "試す";
      submit.addEventListener("click", () => {
        if (values.join("") === puzzle.answer) {
          onSolve();
        } else {
          feedback.textContent = "違うようだ。ダイヤルを合わせ直そう。";
        }
      });

      const close = document.createElement("button");
      close.className = "button button-quiet";
      close.type = "button";
      close.tabIndex = -1;
      close.textContent = "閉じる";
      close.addEventListener("click", onClose);

      actions.append(submit, close);
      panel.append(prompt, dials, feedback, actions);
      return panel;
    },
  };
}
