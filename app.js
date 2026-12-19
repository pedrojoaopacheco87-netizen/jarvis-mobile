const messages = document.querySelector("#messages");
const statusLabel = document.querySelector("#status");
const hint = document.querySelector("#voice-hint");
const orb = document.querySelector("#orb");
const form = document.querySelector("#message-form");
const input = document.querySelector("#message-input");
const pendingAction = document.querySelector("#pending-action");
const actionLabel = document.querySelector("#action-label");
const settings = document.querySelector("#settings");
const voiceToggle = document.querySelector("#voice-toggle");

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;
let actionUrl = "";

function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = `message ${sender}`;
  message.textContent = text;
  messages.append(message);
  message.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function setStatus(status, prompt = "Toque no orbe para falar") {
  statusLabel.textContent = status;
  hint.textContent = prompt;
}

function speak(text) {
  if (!voiceToggle.checked || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "pt-BR";
  window.speechSynthesis.speak(utterance);
}

function proposeCall(command) {
  const contact = command.replace(/^(jarvis[,\s]*)?(ligar|telefone|telefonar)\s+(para\s+)?/i, "").trim();
  if (!contact) return null;
  const digits = contact.replace(/\D/g, "");
  if (digits.length < 8) {
    return { reply: "Para preparar uma ligação, envie um número de telefone com DDD." };
  }
  const phone = `${contact.startsWith("+") ? "+" : ""}${digits}`;
  return {
    reply: `Posso abrir o telefone para ligar para ${contact}. Você decide se inicia a chamada.`,
    action: { label: `Abrir o telefone para ${contact}`, url: `tel:${phone}` },
  };
}

function respond(command) {
  const normalized = command.trim().toLocaleLowerCase("pt-BR");
  if (!normalized) return;

  addMessage(command, "user");
  pendingAction.hidden = true;
  actionUrl = "";

  const call = proposeCall(command);
  if (call) {
    if (call.action) {
      actionLabel.textContent = call.action.label;
      actionUrl = call.action.url;
      pendingAction.hidden = false;
    }
    addMessage(call.reply, "assistant");
    speak(call.reply);
    return;
  }

  let reply;
  if (/\b(olá|ola|oi|bom dia|boa tarde|boa noite)\b/.test(normalized)) {
    reply = "Olá! Estou pronto. Como posso ajudar?";
  } else if (/\b(horas?|horário|horario)\b/.test(normalized)) {
    reply = `Agora são ${new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date())}.`;
  } else if (/\b(data|dia de hoje)\b/.test(normalized)) {
    reply = `Hoje é ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "full" }).format(new Date())}.`;
  } else if (/\b(ajuda|o que você faz|o que voce faz)\b/.test(normalized)) {
    reply = "Posso conversar, informar a hora e a data, e preparar uma ligação para você confirmar. Esta versão funciona sem uma conta ou serviço de IA.";
  } else {
    reply = "Ainda estou aprendendo a fazer isso. Por enquanto, posso ajudar com a hora, a data ou preparar uma ligação para você confirmar.";
  }
  addMessage(reply, "assistant");
  speak(reply);
}

orb.addEventListener("click", () => {
  if (!SpeechRecognition) {
    setStatus("Voz indisponível", "Seu navegador não oferece reconhecimento de voz. Você pode escrever abaixo.");
    input.focus();
    return;
  }
  if (recognition) {
    recognition.stop();
    return;
  }
  recognition = new SpeechRecognition();
  recognition.lang = "pt-BR";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => {
    orb.classList.add("listening");
    orb.setAttribute("aria-label", "Parar de ouvir");
    setStatus("Ouvindo", "Estou ouvindo... toque no orbe para parar");
  };
  recognition.onresult = (event) => respond(event.results[0][0].transcript);
  recognition.onerror = (event) => {
    setStatus("Voz indisponível", event.error === "not-allowed" ? "Permita o acesso ao microfone nas configurações do navegador." : "Não consegui ouvir. Você pode tentar novamente ou escrever.");
  };
  recognition.onend = () => {
    recognition = null;
    orb.classList.remove("listening");
    orb.setAttribute("aria-label", "Começar a falar com o Jarvis");
    if (statusLabel.textContent === "Ouvindo") setStatus("Pronto");
  };
  recognition.start();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  respond(input.value);
  input.value = "";
  input.focus();
});

document.querySelector("#confirm-action").addEventListener("click", () => {
  if (!actionUrl) return;
  window.location.href = actionUrl;
  pendingAction.hidden = true;
  actionUrl = "";
});

document.querySelector("#clear-button").addEventListener("click", () => {
  messages.replaceChildren();
  pendingAction.hidden = true;
  actionUrl = "";
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  setStatus("Pronto");
});

document.querySelector("#settings-button").addEventListener("click", () => settings.showModal());
