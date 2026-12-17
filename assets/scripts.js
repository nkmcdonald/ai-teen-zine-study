const CONFIG = {
      assentForm:   "",  // e.g. https://forms.gle/...
      uploadZine1:  "",  // Google Form / Qualtrics link for Zine 1 upload
      uploadZine2:  "",  // Google Form / Qualtrics link for Zine 2 upload
      contactEmail: "AIteen@proton.me",
      studyFooter:  "GMU DAI Lab · IRB #STUDY00001172"
    };
    /* ========================================== */

    document.querySelectorAll("[data-link]").forEach(el => {
      const val = CONFIG[el.dataset.link];
      if (el.hasAttribute("data-mailto")) {
        el.textContent = val;
        el.href = "mailto:" + val;
      } else if (val) {
        el.href = val;
      } else {
        el.classList.add("disabled");
        el.textContent = el.textContent + " (link coming soon)";
        el.removeAttribute("href");
      }
    });
    document.querySelectorAll("[data-link-text]").forEach(el => {
      el.textContent = CONFIG[el.dataset.linkText] || "";
    });

/* Workshop accessibility controls */

const accessibilityPanel = document.querySelector(".accessibility-panel");

if (accessibilityPanel) {
  const root = document.documentElement;
  const announce = message => {
    document.querySelector("#accessibility-status").textContent = message;
  };

  const darkMode = document.querySelector("#dark-mode-toggle");

  darkMode.addEventListener("click", () => {
    const enabled = darkMode.getAttribute("aria-checked") !== "true";
    darkMode.setAttribute("aria-checked", String(enabled));

    if (enabled) {
      root.dataset.theme = "dark";
    } else {
      delete root.dataset.theme;
    }
  });

  const textSizes = [100, 112.5, 125, 150, 175, 200];
  const enlarge = document.querySelector("#increase-text");
  const reset = document.querySelector("#reset-text");
  let textSizeIndex = 0;

  function updateTextSize() {
    const size = textSizes[textSizeIndex];
    root.style.fontSize = textSizeIndex === 0 ? "" : `${size}%`;
    enlarge.disabled = textSizeIndex === textSizes.length - 1;
    reset.disabled = textSizeIndex === 0;
    announce(`Text size ${size} percent.`);
  }

  enlarge.addEventListener("click", () => {
    textSizeIndex += 1;
    updateTextSize();
  });

  reset.addEventListener("click", () => {
    textSizeIndex = 0;
    updateTextSize();
  });

  reset.disabled = true;

  const read = document.querySelector("#read-page");
  const stop = document.querySelector("#stop-reading");
  const previous = document.querySelector("#previous-sentence");
  const next = document.querySelector("#next-sentence");
  const rate = document.querySelector("#speech-rate");
  const rateValue = document.querySelector("#speech-rate-value");
  const content = document.querySelector("#wrap");
  const speech = window.speechSynthesis;

  if (!speech || !window.SpeechSynthesisUtterance || !content) {
    read.disabled = true;
    rate.disabled = true;
    accessibilityPanel.querySelector(".accessibility-help").textContent =
      "Read aloud is unavailable in this browser.";
  } else {
    const language = root.lang || "en";
    const segmenter = typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(language, { granularity: "sentence" })
      : null;

    let sentences = [];
    let position = 0;
    let reading = false;
    let currentUtterance = null;
    let highlighted = null;

    function getSentences() {
      const blocks = content.querySelectorAll(
        "h2, h3, p, li, figcaption, .photo-step, .dot-row"
      );

      return Array.from(blocks).flatMap(block => {
        const text = block.innerText.replace(/\s+/g, " ").trim();
        if (!text) return [];

        const parts = segmenter
          ? Array.from(segmenter.segment(text), part => part.segment)
          : (text.match(/[^.!?]+(?:[.!?]+|$)/g) || [text]);

        return parts.map(part => ({ text: part.trim(), block }));
      });
    }

    function updateButtons() {
      const active = sentences.length > 0;
      read.setAttribute("aria-pressed", String(reading));
      stop.disabled = !active;
      previous.disabled = !active || position === 0;
      next.disabled = !active || position >= sentences.length - 1;
    }

    function updateHighlight(block) {
      highlighted?.classList.remove("speech-current");
      highlighted = block;
      highlighted?.classList.add("speech-current");
    }

    function cancelSpeech() {
      currentUtterance = null;
      speech.cancel();
    }

    function finishReading(message) {
      reading = false;
      cancelSpeech();
      updateHighlight(null);
      sentences = [];
      position = 0;
      updateButtons();
      announce(message);
    }

    function speakCurrentSentence() {
      const sentence = sentences[position];
      cancelSpeech();
      updateHighlight(sentence.block);

      const utterance = new SpeechSynthesisUtterance(sentence.text);
      utterance.lang = language;
      utterance.rate = Number(rate.value);
      currentUtterance = utterance;

      utterance.onend = () => {
        if (currentUtterance !== utterance) return;

        if (position === sentences.length - 1) {
          finishReading("Finished reading.");
          return;
        }

        position += 1;
        updateButtons();
        speakCurrentSentence();
      };

      utterance.onerror = () => {
        if (currentUtterance === utterance) {
          finishReading("Read aloud stopped. Select Read page to try again.");
        }
      };

      speech.speak(utterance);
    }

    function moveSentence(offset) {
      position += offset;
      updateButtons();

      if (reading) {
        speakCurrentSentence();
      } else {
        updateHighlight(sentences[position].block);
      }
    }

    rate.addEventListener("input", () => {
      rateValue.textContent = `${rate.value}×`;
    });

    read.addEventListener("click", () => {
      if (reading) {
        reading = false;
        cancelSpeech();
        updateButtons();
        announce("Reading paused. Select Read page to resume.");
        return;
      }

      if (!sentences.length) sentences = getSentences();
      if (!sentences.length) return;

      reading = true;
      updateButtons();
      announce("Reading workshop instructions.");
      speakCurrentSentence();
    });

    stop.addEventListener("click", () => finishReading("Reading stopped."));
    previous.addEventListener("click", () => moveSentence(-1));
    next.addEventListener("click", () => moveSentence(1));

    updateButtons();
  }
}