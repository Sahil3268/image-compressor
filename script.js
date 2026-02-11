const fileInput = document.getElementById('fileInput');
const dropArea = document.getElementById('dropArea');
const origPreview = document.getElementById('origPreview');
const outPreview = document.getElementById('outPreview');
const origInfo = document.getElementById('origInfo');
const outInfo = document.getElementById('outInfo');
const compressBtn = document.getElementById('compressBtn');
const formatSelect = document.getElementById('formatSelect');
const qualityEl = document.getElementById('quality');
const qualityLabel = document.getElementById('qualityLabel');
const maxWidthEl = document.getElementById('maxWidth');
const downloadBtn = document.getElementById('downloadBtn');

let currentFile = null;

qualityEl.addEventListener('input', () => {
  qualityLabel.textContent = qualityEl.value;
});

dropArea.addEventListener('click', () => fileInput.click());

['dragenter', 'dragover'].forEach(ev => {
  dropArea.addEventListener(ev, e => {
    e.preventDefault();
    dropArea.classList.add('hover');
  });
});
['dragleave', 'drop'].forEach(ev => {
  dropArea.addEventListener(ev, e => {
    e.preventDefault();
    dropArea.classList.remove('hover');
  });
});

dropArea.addEventListener('drop', e => {
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) handleFile(file);
});

fileInput.addEventListener('change', e => {
  const file = e.target.files && e.target.files[0];
  if (file) handleFile(file);
});

function handleFile(file) {
  if (!file.type.startsWith('image/')) return alert('Please select an image file');
  currentFile = file;
  const url = URL.createObjectURL(file);
  origPreview.src = url;
  origPreview.onload = () => URL.revokeObjectURL(url);
  origInfo.textContent = `${file.type} — ${formatBytes(file.size)}`;
  outPreview.src = '';
  outInfo.textContent = '';
  downloadBtn.removeAttribute('href');
}

compressBtn.addEventListener('click', async () => {
  if (!currentFile) return alert('Select or drop an image first');
  compressBtn.disabled = true;
  compressBtn.textContent = 'Compressing...';
  try {
    const result = await compressImage(currentFile,
      formatSelect.value,
      parseFloat(qualityEl.value),
      parseInt(maxWidthEl.value) || 0
    );
    outPreview.src = result.url;
    outInfo.textContent = `${result.type} — ${formatBytes(result.size)} (saved ${formatBytes(currentFile.size - result.size)})`;
    downloadBtn.href = result.url;
    const ext = mimeToExt(result.type);
    downloadBtn.download = `compressed${ext}`;
  } catch (err) {
    alert('Compression failed: ' + err.message);
  } finally {
    compressBtn.disabled = false;
    compressBtn.textContent = 'Compress';
  }
});

function compressImage(file, outType, quality = 0.8, maxWidth = 0) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Unable to load image'));
    img.onload = () => {
      const origW = img.naturalWidth;
      const origH = img.naturalHeight;
      let targetW = origW;
      let targetH = origH;
      if (maxWidth > 0 && origW > maxWidth) {
        targetW = maxWidth;
        targetH = Math.round((origH * maxWidth) / origW);
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(blob => {
        if (!blob) return reject(new Error('Compression produced no data'));
        const url = URL.createObjectURL(blob);
        resolve({ blob, url, size: blob.size, type: blob.type || outType });
      }, outType, outType === 'image/png' ? undefined : quality);
    };
    const url = URL.createObjectURL(file);
    img.src = url;
  });
}

function mimeToExt(mime){
  if (mime === 'image/jpeg') return '.jpg';
  if (mime === 'image/webp') return '.webp';
  if (mime === 'image/png') return '.png';
  return '';
}

function formatBytes(bytes){
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B','KB','MB','GB'];
  const i = Math.floor(Math.log(bytes)/Math.log(k));
  return parseFloat((bytes/Math.pow(k,i)).toFixed(2)) + ' ' + sizes[i];
}
