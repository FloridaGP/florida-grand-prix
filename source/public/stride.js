const strideHost = document.querySelector('#stride-host');
const strideAudio = strideHost.querySelector('audio');
const strideTrigger = strideHost.querySelector('.stride-trigger');
const strideLabel = strideHost.querySelector('.stride-trigger-label');
const strideError = strideHost.querySelector('.stride-error');

function setStrideLabel(label) {
  strideTrigger.setAttribute('aria-label', label);
  strideLabel.textContent = label;
}

async function playStride() {
  strideError.hidden = true;
  try {
    await strideAudio.play();
  } catch (error) {
    // A browser that requires a gesture can still play from the mascot button.
    strideError.hidden = ['NotAllowedError', 'AbortError'].includes(error.name);
  }
}

strideAudio.addEventListener('play', () => setStrideLabel('Pause Stride'));
strideAudio.addEventListener('playing', () => strideHost.classList.add('is-speaking'));

for (const event of ['pause', 'ended', 'waiting', 'seeking', 'error']) {
  strideAudio.addEventListener(event, () => strideHost.classList.remove('is-speaking'));
}

strideAudio.addEventListener('pause', () => setStrideLabel('Hear Stride'));
strideAudio.addEventListener('ended', () => setStrideLabel('Replay Stride'));
strideAudio.addEventListener('error', () => {
  setStrideLabel('Hear Stride');
  strideError.hidden = false;
});

strideTrigger.addEventListener('click', () => {
  if (strideAudio.paused || strideAudio.ended) {
    playStride();
  } else {
    strideAudio.pause();
  }
});

strideTrigger.disabled = false;
strideLabel.hidden = false;
strideAudio.hidden = true;

playStride();
