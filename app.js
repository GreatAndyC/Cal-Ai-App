const imageInput = document.getElementById('imageInput');
const recognizeButton = document.getElementById('recognizeButton');
const statusEl = document.getElementById('status');
const resultsEl = document.getElementById('results');
const previewContainer = document.getElementById('preview');
const previewImage = document.getElementById('previewImage');

let previewObjectUrl = null;
const ACCESS_TOKEN = '24.983cafcb77b637f726c37032c59427ae.2592000.1761372421.282335-120175047';

imageInput.addEventListener('change', () => {
  const file = imageInput.files[0] || null;

  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }

  if (file) {
    previewObjectUrl = URL.createObjectURL(file);
    previewImage.src = previewObjectUrl;
    previewContainer.hidden = false;
    statusEl.textContent = '已选择图片，点击识别按钮继续。';
    recognizeButton.disabled = false;
  } else {
    previewImage.removeAttribute('src');
    previewContainer.hidden = true;
    statusEl.textContent = '';
    recognizeButton.disabled = true;
  }

  statusEl.classList.remove('error');
  resultsEl.innerHTML = '';
});

recognizeButton.addEventListener('click', async () => {
  const file = imageInput.files[0];
  if (!file) {
    return;
  }

  statusEl.textContent = '正在上传并识别，请稍候…';
  statusEl.classList.remove('error');
  recognizeButton.disabled = true;
  resultsEl.innerHTML = '';

  try {
    const base64Image = await readFileAsBase64(file);
    const payload = new URLSearchParams({
      image: base64Image,
      top_num: '3'
    });

    const response = await fetch(`https://aip.baidubce.com/rest/2.0/image-classify/v2/dish?access_token=${ACCESS_TOKEN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: payload.toString()
    });

    const data = await response.json();

    if (data.error_code) {
      throw new Error(data.error_msg || 'API 调用失败');
    }

    if (!Array.isArray(data.result) || data.result.length === 0) {
      statusEl.textContent = '未识别到菜品，请尝试其他图片。';
      return;
    }

    statusEl.textContent = '识别完成：';
    renderResults(data.result);
  } catch (error) {
    console.error(error);
    statusEl.textContent = `识别失败：${error.message || '未知错误'}`;
    statusEl.classList.add('error');
  } finally {
    recognizeButton.disabled = false;
  }
});

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result || '';
      const stripped = result.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      resolve(stripped);
    };

    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

function renderResults(results) {
  resultsEl.innerHTML = results
    .map((item) => {
      const calorieValue = Number.parseFloat(item.calorie);
      const probabilityValue = Number.parseFloat(item.probability);

      const calorie = Number.isFinite(calorieValue)
        ? `${calorieValue.toFixed(0)} kcal/100g`
        : '卡路里未知';

      const probability = Number.isFinite(probabilityValue)
        ? `${(probabilityValue * 100).toFixed(2)}%`
        : '置信度未知';

      const name = item && typeof item.name === 'string' && item.name.trim()
        ? item.name.trim()
        : '未知菜品';

      return `
        <div class="result-card">
          <h3>${name}</h3>
          <p>卡路里：${calorie}</p>
          <p>置信度：${probability}</p>
        </div>
      `;
    })
    .join('');
}