chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
     console.log("[Content] Got credentials", message.payload);
  if (message.action === "performLogin") {
	  console.log("reached2");
    const cred = message.payload;
    if (
      !cred ||
      !cred.username ||
      !cred.password
  
    )
      return;

    console.log("[Content Script] Received credentials:", cred);
    let resultSent = false;
    function setNativeValue(element, value) {
      const prototype = Object.getPrototypeOf(element);
      const valueSetter = Object.getOwnPropertyDescriptor(
        prototype,
        "value"
      )?.set;
      valueSetter?.call(element, value);
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));
      element.dispatchEvent(new Event("blur", { bubbles: true })); //
    }
    // Autofill username and password
    const waitForInputs = setInterval(() => {
      const userIdInput = document.querySelector("#username");
      const passwordInput = document.querySelector("#password");

      if (userIdInput && passwordInput) {
        console.log("[Content Script] Autofilling credentials...");
        setNativeValue(userIdInput, cred.username);
        setNativeValue(passwordInput, cred.password);
        clearInterval(waitForInputs);
      }
    }, 200);

    // Reset flags when captcha input is touched
    const captchaResetWatcher = setInterval(() => {
      const captchaInput = document.querySelector("#captchaValue");
      if (captchaInput && !captchaInput.__listenerAttached) {
        captchaInput.focus();
        captchaInput.addEventListener("input", () => {
          window.__captchaAlertShown = false;
          window.__loginClicked = false;
        });
        captchaInput.__listenerAttached = true;
      }
    }, 500);

    // Master watcher — handles both click and success/error
    const masterWatcher = setInterval(() => {
      if (resultSent) return;

      const url = window.location.href;
      const onLoginPage = url.includes("reporting-webapp/login");
      const onUserListingPage = url.includes(
        "reporting-webapp/portal/reUserListing"
      );

      const captchaInput = document.querySelector("#captchaValue");
      const loginBtn = document.querySelector("#loginBtn");
      const passwordInput = document.querySelector("#password");
      const errorDiv = document.querySelector("span.err");

      if (onLoginPage) {
        if (
          captchaInput &&
          captchaInput.value.trim().length >= 5 &&
          loginBtn &&
          !window.__loginClicked
        ) {
          console.log("✅ CAPTCHA entered. Clicking Login...");
          loginBtn.click();
          window.__loginClicked = true;
          return;
        }

        //  Captcha Error
        const errorText = errorDiv?.innerText?.toLowerCase().trim() || "";
        if (
          errorText.includes("enter valid letters shown") &&
          !window.__captchaAlertShown
        ) {
          console.warn(" Captcha invalid");
          alert("Invalid Captcha. Please try again.");
          window.__captchaAlertShown = true;
          window.__loginClicked = false;

          // Clear captcha and refill password
          if (captchaInput) {
            captchaInput.value = "";
            captchaInput.focus();
          }

          if (passwordInput) {
            passwordInput.value = "";
            setTimeout(() => {
              setNativeValue(passwordInput, cred.password);
            }, 300);
          }

          // Optional: clear visual error
          errorDiv.innerText = "";
        }
      }

      // if (onUserListingPage) {
      //   console.log(
      //     " Login success detected! Proceeding to fill details on UserListingPage"
      //   );
      //   let select = document.getElementById("formType");
      //   select.value = "AAACM2931R.ZN888,"; // set value of desired option
      //   select.dispatchEvent(new Event("change"));

      //   clearInterval(masterWatcher);
      //   clearInterval(captchaResetWatcher);

      //   resultSent = true;
      // }

      //  Unexpected page
      if (!onLoginPage && !onUserListingPage) {
        console.warn(" Unknown redirection or failure");
        clearInterval(masterWatcher);
        clearInterval(captchaResetWatcher);
        resultSent = true;
        chrome.runtime.sendMessage({
          type: "TO_ANGULAR",
          data: "Login failed",
        });
      }
    }, 1000);

    // Safety hard timeout
    setTimeout(() => {
      if (!resultSent) {
        clearInterval(masterWatcher);
        clearInterval(captchaResetWatcher);
        resultSent = true;
        console.log("⚠️ Timeout fallback triggered");
        chrome.runtime.sendMessage({
          type: "TO_ANGULAR",
          data: "Timeout/Unknown result",
        });
      }
    }, 30000); 
  }
});


(function autoDetectLoginSuccess() {
  chrome.storage.local.get(["onFlow"], (res) => {
    if (!res.onFlow) return;


  const isOnNextPage = window.location.href.includes(
    "reporting-webapp/portal/reUserListing"
  );
  if (isOnNextPage) {
    console.log(
      "Login success detected! Proceeding to fill details on UserListingPage"
    );

   
    chrome.storage.local.get(["itdrein"], (result) => {
      const storedValue = result.itdrein || ""; // fallback if not set

      let formselect = document.getElementById("formType");
      if (formselect) {
        formselect.value = storedValue+",";
        formselect.dispatchEvent(new Event("change"));
      }

      let itdrenSelect = document.getElementById("itdrein");
      if (itdrenSelect) {
        itdrenSelect.value = storedValue;
        itdrenSelect.dispatchEvent(new Event("change"));
      }

      console.log("✅ Auto-detected Next page with stored value:", storedValue);
    });

    setInterval(() => {
      const proceedButton = document.getElementById("proceedBtn");
      if (proceedButton) proceedButton.click();
    }, 1000);

    if (
      window.location.href.includes(
        "https://report.insight.gov.in/reporting-webapp/portal/rememberLoginSession"
      )
    ) {
      selectAuthorizedPersonInterval();
    }
  }
});
})();


const selectAuthorizedPersonInterval = setInterval(() => {
  if (selectByText("authPersonType", "Principal Officer")) {
     setInterval(() => {
      const proceedButton = document.getElementById("proceedBtn");
      if (proceedButton) {
        proceedButton.click();
       
      }
    }, 1000);
    clearInterval(selectAuthorizedPersonInterval);
  }
}, 1000);



const selectByText = (selectId, text) => {
  const select = document.getElementById(selectId);
  if (!select) return false;

  for (const option of select.options) {
    if (option.text.trim() === text) {
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      console.log(`Selected: ${text}`);
      return true;
    }
  }
  return false;
};


(function onDashBoardPage() {
  if (!window.location.href.includes("https://report.insight.gov.in/reporting-webapp/portal/home")) return;

  // keys you want to remove — adjust as needed
  const keysToRemove = [
    "onFlow",
    "itdrein",
  ];

  chrome.storage.local.remove(keysToRemove, () => {
    if (chrome.runtime.lastError) {
      console.error("Storage remove error:", chrome.runtime.lastError);
    } else {
      console.log("Removed storage keys:", keysToRemove);
    }
  });

  // // alternative: remove everything
  // chrome.storage.local.clear(() => {
  //   console.log("Cleared all chrome.storage.local data");
  // });
})();
