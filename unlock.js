(function () {
  "use strict";

  var SESSION_KEY = "thudzy51-session-aes-key";
  var THEME_KEY = "thudzy51-theme";
  var payloadPromise = null;

  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  function bytesToB64(bytes) {
    var bin = "";
    for (var i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function fetchPayload() {
    if (!payloadPromise) {
      payloadPromise = fetch("./encrypted-payload.json", { cache: "no-store" }).then(function (r) {
        if (!r.ok) throw new Error("Failed to load encrypted bundle");
        return r.json();
      });
    }
    return payloadPromise;
  }

  function deriveAesKey(password, saltBytes, iterations) {
    var enc = new TextEncoder();
    return crypto.subtle
      .importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"])
      .then(function (baseKey) {
        return crypto.subtle.deriveKey(
          {
            name: "PBKDF2",
            salt: saltBytes,
            iterations: iterations,
            hash: "SHA-256"
          },
          baseKey,
          { name: "AES-GCM", length: 256 },
          true,
          ["decrypt"]
        );
      });
  }

  function importRawAesKey(rawB64) {
    return crypto.subtle.importKey(
      "raw",
      b64ToBytes(rawB64),
      { name: "AES-GCM" },
      false,
      ["decrypt"]
    );
  }

  function decryptWithKey(aesKey, bundle) {
    return crypto.subtle
      .decrypt(
        { name: "AES-GCM", iv: b64ToBytes(bundle.iv) },
        aesKey,
        b64ToBytes(bundle.ct)
      )
      .then(function (plainBuf) {
        var text = new TextDecoder().decode(plainBuf);
        return JSON.parse(text);
      });
  }

  function mountDecryptedSite(decrypted) {
    window.__SITE_LOCK__ = function () {
      try {
        sessionStorage.removeItem(SESSION_KEY);
      } catch (e) {}
      window.location.reload();
    };

    document.body.innerHTML = decrypted.bodyHtml;
    window.scrollTo(0, 0);

    // Execute decrypted data.js and app.js in global scope
    (0, eval)(decrypted.dataScript);
    (0, eval)(decrypted.appScript);
  }

  function initLockThemeToggle() {
    var btn = document.getElementById("lock-theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") || "light";
      var next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", next === "dark" ? "#0b0c0e" : "#fafafa");
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {}
    });
  }

  function initEyeToggle() {
    var eye = document.getElementById("lock-eye");
    var input = document.getElementById("lock-password");
    if (!eye || !input) return;
    eye.addEventListener("click", function () {
      input.type = input.type === "password" ? "text" : "password";
      input.focus();
    });
  }

  function showError(msg) {
    var errEl = document.getElementById("lock-error");
    var card = document.getElementById("lock-card");
    if (errEl) errEl.textContent = msg;
    if (card) {
      card.classList.remove("is-shake");
      void card.offsetWidth;
      card.classList.add("is-shake");
    }
  }

  function trySessionAutoUnlock() {
    var savedKey = null;
    try {
      savedKey = sessionStorage.getItem(SESSION_KEY);
    } catch (e) {}
    if (!savedKey || !window.crypto || !window.crypto.subtle) return;

    fetchPayload()
      .then(function (bundle) {
        return importRawAesKey(savedKey).then(function (aesKey) {
          return decryptWithKey(aesKey, bundle);
        });
      })
      .then(function (decrypted) {
        mountDecryptedSite(decrypted);
      })
      .catch(function () {
        try {
          sessionStorage.removeItem(SESSION_KEY);
        } catch (e) {}
      });
  }

  function initForm() {
    var form = document.getElementById("lock-form");
    var input = document.getElementById("lock-password");
    var submit = document.getElementById("lock-submit");
    var errEl = document.getElementById("lock-error");
    if (!form || !input || !submit) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var pwd = input.value;
      if (!pwd) return;

      if (!window.crypto || !window.crypto.subtle) {
        showError("当前浏览器环境不支持 Web Crypto 解密，请使用 HTTPS 打开。");
        return;
      }

      if (errEl) errEl.textContent = "";
      submit.disabled = true;
      submit.textContent = "正在验证解密…";

      fetchPayload()
        .then(function (bundle) {
          return deriveAesKey(pwd, b64ToBytes(bundle.salt), bundle.iter).then(function (aesKey) {
            return decryptWithKey(aesKey, bundle).then(function (decrypted) {
              return crypto.subtle.exportKey("raw", aesKey).then(function (rawBuf) {
                try {
                  sessionStorage.setItem(SESSION_KEY, bytesToB64(new Uint8Array(rawBuf)));
                } catch (err) {}
                return decrypted;
              });
            });
          });
        })
        .then(function (decrypted) {
          mountDecryptedSite(decrypted);
        })
        .catch(function () {
          submit.disabled = false;
          submit.textContent = "进入主页 · Unlock";
          input.select();
          showError("密码不正确，请重试 / Incorrect password.");
        });
    });
  }

  initLockThemeToggle();
  initEyeToggle();
  initForm();
  trySessionAutoUnlock();
})();
