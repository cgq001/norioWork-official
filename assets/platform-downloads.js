// 下载链接固定，不请求远端识别服务，也不上传设备信息。
export const DOWNLOADS = Object.freeze({
  'windows-x64': { label: 'Windows x64', url: 'https://cnd.norio.top/norio-work/norioWork-windows-x64-setup.exe' },
  'macos-arm64': { label: 'Mac Apple 芯片版', url: 'https://cnd.norio.top/norio-work/norioWork-macos-arm64.dmg' },
  'macos-x64': { label: 'Mac Intel 芯片版', url: 'https://cnd.norio.top/norio-work/norioWork-macos-x64.dmg' }
});

export function classifyPlatform({ userAgent = '', platform = '', mobile = false, maxTouchPoints = 0, architecture = '', renderer = '' } = {}) {
  const mac = /Mac|macOS/i.test(platform + ' ' + userAgent);
  // iPad 的桌面模式也可能报告 MacIntel，不应分配桌面 dmg。
  if (mobile || /Android|iPhone|iPad|iPod|Windows Phone/i.test(userAgent) || (mac && maxTouchPoints > 1)) {
    return { key: null, reason: 'unsupported' };
  }
  if (/^Win/i.test(platform) || /Windows NT/i.test(userAgent)) return { key: 'windows-x64', reason: 'matched' };
  if (!mac) return { key: null, reason: 'unsupported' };
  if (/^(arm|arm64|aarch64)$/i.test(architecture) || /MacARM|aarch64|arm64/i.test(platform + ' ' + userAgent)) {
    return { key: 'macos-arm64', reason: 'matched' };
  }
  if (/^(x86|x86_64|x64|amd64)$/i.test(architecture)) return { key: 'macos-x64', reason: 'matched' };
  if (/Apple\s+(?:M\d|A\d|AGX)/i.test(renderer)) return { key: 'macos-arm64', reason: 'matched' };
  if (/Intel|AMD|Radeon|NVIDIA|GeForce/i.test(renderer)) return { key: 'macos-x64', reason: 'matched' };
  // “Intel Mac OS X”、MacIntel 和泛化的 Apple GPU 都不足以确认真实芯片。
  return { key: null, reason: 'mac-unknown' };
}

function readMacRenderer() {
  if (typeof document === 'undefined') return '';
  let gl;
  try {
    const canvas = document.createElement('canvas');
    gl = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true });
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) || '') : '';
  } catch { return ''; }
  finally { gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
}

function snapshot(nav) {
  return {
    userAgent: nav.userAgent || '',
    platform: nav.userAgentData?.platform || nav.platform || '',
    mobile: nav.userAgentData?.mobile || false,
    maxTouchPoints: nav.maxTouchPoints || 0
  };
}

export async function detectPlatform(nav, { readRenderer = readMacRenderer, timeoutMs = 500 } = {}) {
  const base = snapshot(nav);
  const initial = classifyPlatform(base);
  if (initial.reason !== 'mac-unknown') return initial;
  let timer;
  try {
    if (typeof nav.userAgentData?.getHighEntropyValues === 'function') {
      const values = await Promise.race([
        nav.userAgentData.getHighEntropyValues(['architecture']),
        new Promise(resolve => { timer = setTimeout(() => resolve({}), timeoutMs); })
      ]);
      const hinted = classifyPlatform({ ...base, architecture: values?.architecture || '' });
      if (hinted.key) return hinted;
    }
  } catch { /* 不支持、权限限制或拒绝时，继续使用可用的本地信息。 */ }
  finally { clearTimeout(timer); }
  try { return classifyPlatform({ ...base, renderer: readRenderer() }); }
  catch { return initial; }
}

if (typeof document !== 'undefined' && typeof navigator !== 'undefined') {
  const automaticLinks = [...document.querySelectorAll('[data-auto-download]')];
  const manualLinks = [...document.querySelectorAll('[data-platform-download]')];
  let settled = false;
  function apply(result) {
    const download = DOWNLOADS[result.key];
    automaticLinks.forEach(link => {
      link.href = download?.url || '#download-versions';
      link.title = download ? '下载 ' + download.label : '手动选择适合电脑的安装包';
      if (download) link.dataset.resolvedPlatform = result.key;
      else delete link.dataset.resolvedPlatform;
    });
    manualLinks.forEach(link => {
      const key = link.dataset.platformDownload;
      if (!Object.hasOwn(DOWNLOADS, key)) return;
      link.href = DOWNLOADS[key].url;
      link.classList.toggle('is-recommended', key === result.key);
    });
    document.querySelectorAll('[data-download-hint]').forEach(hint => {
      hint.textContent = download ? '已为你匹配 ' + download.label : result.reason === 'mac-unknown' ? '请选择这台 Mac 对应的芯片版本' : '请选择 Windows 或 Mac 安装包';
    });
  }
  apply(classifyPlatform(snapshot(navigator)));
  const detection = detectPlatform(navigator).then(result => { apply(result); settled = true; return result; });
  automaticLinks.forEach(link => link.addEventListener('click', async event => {
    // 首次点击发生在架构检测完成前时，等短暂检测结束，避免下载到错误包。
    if (settled || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const result = await detection;
    window.location.assign(DOWNLOADS[result.key]?.url || '#download-versions');
  }));
}
