/**
 * Copyright 2024 tshnd331
 * This software is released under the MIT License, see LICENSE.
 */

const MEDIA_ORIGIN = 'https://pbs.twimg.com';
const MEDIA_PATH = /^(\/media\/([\w-]+)(?:\.(\w+))?)(?::\w+)?$/;
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'];

// 画像URLを検証し、ダウンロード用のURLとファイル名を返す（Xの画像でなければnull）
function parseMediaUrl(imageUrl) {
    if (!URL.canParse(imageUrl)) return null;

    const url = new URL(imageUrl);
    const match = url.pathname.match(MEDIA_PATH);
    if (url.origin !== MEDIA_ORIGIN || !match) return null;

    const [, path, id, pathExtension] = match;
    const extension = (url.searchParams.get('format') ?? pathExtension)?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(extension)) return null;

    // サイズ指定（末尾の「:small」等とnameパラメータ）を削除
    url.pathname = path;
    url.searchParams.delete('name');
    return { url: url.href, name: `${id}.${extension}` };
}

async function downloadImages(imageUrls) {
    const { folderName } = await chrome.storage.local.get('folderName');
    if (!folderName) {
        console.warn('フォルダ名が未設定のため保存しません');
        return;
    }

    await Promise.all(imageUrls.map(async (imageUrl) => {
        const media = parseMediaUrl(imageUrl);
        if (!media) {
            console.warn('対象外のURLのため保存しません', imageUrl);
            return;
        }

        try {
            await chrome.downloads.download({
                url: media.url,
                filename: `${folderName}/${media.name}`,
                conflictAction: 'overwrite'
            });
        } catch (error) {
            console.error('ダウンロードに失敗しました', media.url, error);
        }
    }));
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.action !== 'download' || !Array.isArray(message.imageUrls)) return;

    downloadImages(message.imageUrls)
        .catch((error) => console.error('保存処理に失敗しました', error))
        .finally(() => sendResponse());

    // 処理が終わるまでService Workerを維持するため、応答を保留する
    return true;
});
