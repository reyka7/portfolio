document.querySelectorAll('.contact-inner').forEach(footer => {
  const title = footer.querySelector('h2');
  const links = footer.querySelector('.contact-links');

  function fitTitle() {
    title.style.fontSize = '40px';

    const range = document.createRange();
    range.selectNodeContents(title);

    const textWidth = range.getBoundingClientRect().width;
    const linksWidth = links.getBoundingClientRect().width;

    if (textWidth > 0) {
      title.style.fontSize = `${40 * linksWidth / textWidth}px`;
    }
  }

  document.fonts.ready.then(fitTitle);
  new ResizeObserver(fitTitle).observe(links);
});
