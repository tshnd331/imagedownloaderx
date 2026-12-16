/**
 * Copyright 2024 tshnd331
 * This software is released under the MIT License, see LICENSE.
 */

function sendMessageToBackground(imageUrl) {
    chrome.runtime.sendMessage({
        action: 'download',
        imageUrl: imageUrl
    });
}

const MEDIA_IMG = 'img[src*="pbs.twimg.com/media/"]';

// クリックされた要素から、未いいね状態のいいねボタンを取得
function findLikeButton(target) {
    // 旧デザイン
    const oldLike = target.closest('button[data-testid="like"]');
    if (oldLike) return oldLike;

    // 新デザイン（data-testidが無いため、ラベルまたはいいね固有の色クラスで判定）
    const button = target.closest('button[aria-pressed="false"]');
    if (!button) return null;
    const label = button.getAttribute('aria-label') ?? '';
    const isLike = /いいね|\blikes?\b/i.test(label) || button.classList.contains('hover:text-magenta-500');
    return isLike ? button : null;
}

// いいねボタンが属するポストの画像を取得
function findImages(like) {
    const post = like.closest('article, div[data-testid="cellInnerDiv"]');
    if (post) return [...post.querySelectorAll(MEDIA_IMG)];

    // 画像表示中のモーダル（返信など別ポストの画像は除く）
    const modal = like.closest('[role="dialog"], dialog, div[aria-labelledby="modal-header"]');
    if (!modal) return [];
    return [...modal.querySelectorAll(MEDIA_IMG)].filter((img) => !img.closest('article'));
}

window.addEventListener('click', function(event) {
    if (!(event.target instanceof Element)) return;

    // 押したいいねボタン取得
    const like = findLikeButton(event.target);
    if (!like) return;

    // Shift+クリック時は保存しない（いいねは通常どおり動作）
    if (event.shiftKey) return;

    // 重複を除いて全画像を保存
    new Set(findImages(like).map((img) => img.src)).forEach((src) => {
        setTimeout(sendMessageToBackground, 500, src);
    });
}, {capture: true});
