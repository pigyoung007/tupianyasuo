/**
 * 图片压缩 - 前端逻辑
 * 使用 Canvas 在浏览器内完成压缩，支持质量调节、预览与下载
 */

(function () {
  'use strict';

  // ---------- DOM 元素 ----------
  var uploadZone = document.getElementById('uploadZone');
  var fileInput = document.getElementById('fileInput');
  var uploadPlaceholder = document.getElementById('uploadPlaceholder');
  var controlSection = document.getElementById('controlSection');
  var previewSection = document.getElementById('previewSection');
  var qualitySlider = document.getElementById('qualitySlider');
  var qualityValue = document.getElementById('qualityValue');
  var originalPreview = document.getElementById('originalPreview');
  var compressedPreview = document.getElementById('compressedPreview');
  var originalDimensions = document.getElementById('originalDimensions');
  var originalFilesize = document.getElementById('originalFilesize');
  var compressedDimensions = document.getElementById('compressedDimensions');
  var compressedFilesize = document.getElementById('compressedFilesize');
  var downloadBtn = document.getElementById('downloadBtn');
  var savings = document.getElementById('savings');

  // ---------- 状态 ----------
  var currentFile = null;       // 当前上传的 File 对象
  var originalImage = null;     // 原始图片元素（用于绘制到 canvas）
  var compressedBlob = null;     // 当前压缩结果的 Blob
  var originalSizeBytes = 0;     // 原图字节数
  var originalWidth = 0;
  var originalHeight = 0;

  // ---------- 工具函数 ----------

  /** 将字节数格式化为可读大小（KB、MB） */
  function formatSize(bytes) {
    if (bytes === 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  /** 显示/隐藏区块 */
  function showSection(section, show) {
    if (!section) return;
    section.style.display = show ? '' : 'none';
    section.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  // ---------- 上传与预览原图 ----------

  function handleFile(file) {
    if (!file || !file.type.match(/^image\/(png|jpeg|jpg|webp|gif)$/i)) {
      return;
    }
    currentFile = file;
    originalSizeBytes = file.size;
    originalFilesize.textContent = formatSize(file.size);

    var img = new Image();
    var url = URL.createObjectURL(file);
    img.onload = function () {
      originalWidth = img.naturalWidth;
      originalHeight = img.naturalHeight;
      originalDimensions.textContent = originalWidth + ' × ' + originalHeight;
      originalPreview.src = url;
      originalPreview.onload = function () {
        URL.revokeObjectURL(url);
      };
      originalImage = img;
      uploadPlaceholder.style.display = 'none';
      showSection(controlSection, true);
      showSection(previewSection, true);
      runCompress();
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  function onFileChange(e) {
    var file = (e.target.files || [])[0];
    handleFile(file);
  }

  function onDrop(e) {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    var file = (e.dataTransfer.files || [])[0];
    handleFile(file);
  }

  function onDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    uploadZone.classList.add('drag-over');
  }

  function onDragLeave() {
    uploadZone.classList.remove('drag-over');
  }

  uploadZone.addEventListener('click', function (e) {
    if (e.target !== fileInput) fileInput.click();
  });
  fileInput.addEventListener('change', onFileChange);
  uploadZone.addEventListener('drop', onDrop);
  uploadZone.addEventListener('dragover', onDragOver);
  uploadZone.addEventListener('dragleave', onDragLeave);

  // ---------- 压缩逻辑 ----------

  /** 根据当前质量在 Canvas 中压缩并生成 Blob，更新压缩预览与大小 */
  function runCompress() {
    if (!originalImage || !currentFile) return;

    var quality = parseInt(qualitySlider.value, 10) / 100;
    qualityValue.textContent = qualitySlider.value + '%';

    var w = originalImage.naturalWidth;
    var h = originalImage.naturalHeight;
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(originalImage, 0, 0);

    // 输出为 JPEG 以支持质量参数，压缩效果明显
    canvas.toBlob(
      function (blob) {
        if (!blob) return;
        compressedBlob = blob;
        compressedDimensions.textContent = w + ' × ' + h;
        compressedFilesize.textContent = formatSize(blob.size);
        var prevUrl = compressedPreview.src;
        if (prevUrl && prevUrl.indexOf('blob:') === 0) URL.revokeObjectURL(prevUrl);
        compressedPreview.src = URL.createObjectURL(blob);
        downloadBtn.disabled = false;

        var saved = originalSizeBytes - blob.size;
        var percent = originalSizeBytes > 0
          ? ((saved / originalSizeBytes) * 100).toFixed(1)
          : 0;
        savings.innerHTML = '节省 <strong>' + formatSize(saved) + '</strong>（约 ' + percent + '%）';
        showSection(savings, true);
      },
      'image/jpeg',
      quality
    );
  }

  qualitySlider.addEventListener('input', runCompress);

  // ---------- 下载 ----------

  downloadBtn.addEventListener('click', function () {
    if (!compressedBlob || !currentFile) return;
    var base = currentFile.name.replace(/\.[^.]+$/, '');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(compressedBlob);
    a.download = base + '_compressed.jpg';
    a.click();
    URL.revokeObjectURL(a.href);
  });
})();
