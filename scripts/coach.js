(() => {
  const portrait = document.querySelector(".coach-portrait");
  if (!portrait) return;

  const silhouette = `<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="770" viewBox="0 0 1040 770">
  <defs>
    <linearGradient id="fade" x2="0" y2="1">
      <stop offset=".83" stop-color="white"/>
      <stop offset="1" stop-color="white" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g fill="url(#fade)">
    <path d="M199 770 L209 750 209 732 217 682 218 650 224 631 223 600 222 590 232 563 239 536 237 505 240 468 232 433 225 409 215 368 209 356
      Q193 348 196 321 L198 291 Q200 261 219 248 Q227 239 240 239 L270 243 304 235 309 230 308 205 302 187
      Q286 167 289 147 L292 141 Q294 111 306 95 Q316 78 343 74 Q368 68 386 82 L399 96 404 107 412 130 415 149 410 158 410 181
      Q413 205 409 218 L405 229 Q403 241 391 246 L391 249 Q408 247 425 264 L449 279 460 280 465 291 Q487 308 500 334 L526 388 541 415
      Q558 434 576 447 Q586 459 591 474 L607 504 Q625 526 635 547 Q643 549 650 559 L663 568 682 569 712 588 743 608
      Q748 616 740 615 L718 604 735 631 Q736 640 727 635 L708 610 719 638 Q720 647 711 642 L689 617 692 642 Q691 649 682 645 L677 618
      L646 607 Q628 604 620 590 L605 581 606 572 Q585 561 560 534 L522 484 502 471 491 471 473 466 456 454
      L455 478 460 534 461 550 463 582 465 606 464 617 Q476 633 473 652 L471 674 474 698 485 728 484 736 494 750 496 770
      L367 770 345 717 323 770Z"/>
  </g>
  <g fill="white" fill-rule="evenodd">
    <path d="M219 652 Q203 609 222 596 L225 632Z M209 752 L147 691 Q137 682 149 674 L161 669 172 648 Q177 637 187 650 Q208 650 217 663 L216 687Z"/>
    <path d="M174 656 L27 535 35 535 41 529 52 541 56 542 70 559 81 562 89 577Z M174 657 L45 547 62 550 73 551 89 573Z"/>
    <path d="M913 0 L922 0 912 9 900 14 Q875 36 855 61 C809 125 846 223 824 312 Q820 340 787 431 L780 429 Q808 352 817 309 C837 180 807 123 850 60 Q882 24 898 13Z"/>
    <path d="M676 580 L679 569 705 541 723 512 739 464 Q744 446 778 420 L785 422 782 449 773 480 750 536 733 562 707 603Z
      M744 484 L751 464 764 471 758 482Z M730 517 L738 500 757 489 749 512Z M717 540 L735 526 736 536Z M696 566 L711 550 728 552 716 576Z"/>
    <path d="M676 607 L687 615 660 639 624 677 605 709 566 730 561 725 569 701 613 648 637 620Z
      M624 651 L629 645 634 655 625 665Z M603 684 L613 667 616 676 604 692Z M590 687 L596 682 595 691Z"/>
    <path d="M630 614 Q637 605 671 604 L687 617 Q671 632 635 623Z M607 706 L606 717 595 723 591 715Z"/>
    <path d="M485 770 Q520 757 563 720 L567 730 502 770Z"/>
    <path d="M783 454 L793 457 789 477 776 474Z M715 549 L728 532 741 532 746 549 737 559 720 556Z M799 592 L804 581 819 581 835 605 821 603 812 609Z"/>
  </g>
  <g fill="none" stroke="white">
    <path stroke-width="1.7" d="M897 14 L516 430 M489 467 L369 770"/>
    <path stroke-width="2.3" d="M506 441 L935 734"/>
    <path stroke-width="7" d="M524 457 L545 473 M737 547 L838 607 M792 623 L852 548"/>
    <path stroke-width="3" d="M49 554 L174 658 M62 550 L174 658"/>
  </g>
</svg>`;
  portrait.style.setProperty("--silhouette", `url("data:image/svg+xml,${encodeURIComponent(silhouette)}")`);

  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      portrait.classList.remove("awaiting-entry");
      observer.disconnect();
    },
    { rootMargin: "0px 0px -6% 0px" },
  );
  portrait.classList.add("awaiting-entry");
  observer.observe(portrait.closest("section"));
})();
