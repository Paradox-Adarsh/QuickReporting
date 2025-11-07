document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');
  const msg = document.getElementById('msg');
  const clearBtn = document.getElementById('clear');

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    // send creds to background to open portal and auto-fill
   chrome.runtime.sendMessage(
    {
      action: "triggerLogin",
      payload: { username, password }
    },
    (response) => {
      console.log("[Popup] Response from background:", response);
    }
  );

  window.close();
  });

  clearBtn.addEventListener('click', () => {
    form.reset();
    msg.textContent = '';
  });
});
