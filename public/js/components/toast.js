let container = null;

function getContainer() {
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }
  return container;
}

export function showToast(message, type = 'info', duration = 4500) {
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', 'alert');

  const msg = document.createElement('span');
  msg.className = 'toast__message';
  msg.textContent = message;

  const close = document.createElement('button');
  close.className = 'toast__close';
  close.setAttribute('aria-label', 'Dismiss');
  close.textContent = '×';

  const remove = () => {
    toast.remove();
    if (getContainer().children.length === 0) {
      container?.remove();
      container = null;
    }
  };

  close.addEventListener('click', remove);
  toast.appendChild(msg);
  toast.appendChild(close);
  getContainer().appendChild(toast);

  if (duration > 0) {
    setTimeout(remove, duration);
  }
}
