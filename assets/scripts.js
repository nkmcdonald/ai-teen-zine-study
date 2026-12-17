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