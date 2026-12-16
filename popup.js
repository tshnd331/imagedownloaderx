/**
 * Copyright 2024 tshnd331
 * This software is released under the MIT License, see LICENSE.
 */

const folderNameInput = document.getElementById('folder-name');
const saveButton = document.getElementById('save-button');

// フォルダ名を検証し、問題があればエラーメッセージを返す
function validateFolderName(folderName) {
    if (/[\\/:*?"<>|\x00-\x1f]/.test(folderName)) return '無効な文字が含まれています';
    if (/^\.|\.$/.test(folderName)) return '先頭と末尾に「.」は使えません';
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(folderName)) return 'この名前はWindowsで使用できません';
    return null;
}

// ポップアップ表示
function showToast(id, message) {
    const toast = document.getElementById(id);
    toast.querySelector('.toast-body').textContent = message;
    bootstrap.Toast.getOrCreateInstance(toast).show();
}

async function saveSettings() {
    const folderName = folderNameInput.value.trim();

    const error = validateFolderName(folderName);
    if (error) {
        showToast('failed-toast', error);
        return;
    }

    try {
        await chrome.storage.local.set({ folderName });
        folderNameInput.value = folderName;
        showToast('success-toast', folderName ? '設定しました' : '設定しました（空欄の間は画像を保存しません）');
    } catch (e) {
        console.error(e);
        showToast('failed-toast', '設定の保存に失敗しました');
    }
}

document.getElementById('settings-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    saveButton.disabled = true;
    try {
        await saveSettings();
    } finally {
        saveButton.disabled = false;
    }
});

document.getElementById('version').textContent = `ver${chrome.runtime.getManifest().version}`;

const { folderName = '' } = await chrome.storage.local.get('folderName');
folderNameInput.value = folderName;
