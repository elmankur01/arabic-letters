// Кнопка «Добавить на главный экран».
// Android и компьютер: браузер сам присылает событие, и мы показываем его окно установки.
// iPhone: такого события нет, поэтому объясняем, что нажать.
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const onIphone = "standalone" in navigator && navigator.maxTouchPoints > 0;
let installPrompt = null;

addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  $("install").hidden = false;
});
addEventListener("appinstalled", () => { $("install").hidden = true; });

$("install").hidden = installed || !onIphone;
$("install").addEventListener("click", () => {
  if (installPrompt) {
    // Одно событие можно показать один раз; если отказались, браузер пришлёт новое
    installPrompt.prompt();
    installPrompt = null;
    $("install").hidden = true;
    return;
  }
  const dialog = $("install-dialog");
  if (dialog.showModal) dialog.showModal();
  else alert("Нажмите «Поделиться» внизу экрана, затем «На экран „Домой“».");
});
