import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [coupleRotY, setCoupleRotY] = useState(0);
  const [cardUnfolded, setCardUnfolded] = useState(false);
  const [mobileInvitationOpen, setMobileInvitationOpen] = useState(false);
  const [invitationOpening, setInvitationOpening] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const invitationOpenTimerRef = useRef(null);
  const lockedScrollProgressRef = useRef(null);
  const scrollFrameRef = useRef(null);
  const audioRef = useRef(null);
  const mandapamVideoRef = useRef(null);
  const venueVideoRef = useRef(null);
  const walkthroughVideoRef = useRef(null);
  const interiorVideoRef = useRef(null);
  const invitationVideoRef = useRef(null);
  const walkthroughProgress = Math.max(0, Math.min(1, (scrollProgress - 0.85) / 0.15));
  const showLocationCard = walkthroughProgress < 0.3;

  const getScrollProgress = () => {
    if (lockedScrollProgressRef.current !== null) return lockedScrollProgressRef.current;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    return maxScroll > 0 ? Math.max(0, Math.min(1.45, window.scrollY / (maxScroll / 1.45))) : 0;
  };

  const getAudio = () => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = "none";
      audio.src = "./assets/wedding-music-replacement.mp3";
      audio.loop = true;
      audioRef.current = audio;
    }
    audioRef.current.muted = false;
    audioRef.current.volume = 1;
    return audioRef.current;
  };

  const handleMusicPlayError = (error) => {
    setMusicOn(false);
    if (error?.name === "NotAllowedError") {
      console.info("Wedding music autoplay was blocked; playback will retry after user interaction.");
    } else if (error?.name !== "AbortError") {
      console.error("Unable to play wedding music:", error);
    }
  };

  const toggleMusic = () => {
    const audio = getAudio();
    if (audio.paused) {
      audio.play().then(() => setMusicOn(true)).catch(handleMusicPlayError);
    } else {
      audio.pause();
      setMusicOn(false);
    }
  };

  const syncVideoSegment = (video, progress, segmentStart, segmentEnd) => {
    if (!video || progress < segmentStart || progress >= segmentEnd) return;
    if (!video.getAttribute("src")) {
      const source = window.matchMedia("(max-width: 768px)").matches && video.dataset.mobileSrc
        ? video.dataset.mobileSrc
        : video.dataset.src;
      if (!source) return;
      video.preload = "auto";
      video.src = source;
      video.load();
    }
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    const videoProgress = (progress - segmentStart) / (segmentEnd - segmentStart);
    const targetTime = videoProgress * video.duration;
    if (Math.abs(video.currentTime - targetTime) >= 1 / 30) {
      video.currentTime = targetTime;
    }
  };

  const syncMandapamVideo = (progress) => syncVideoSegment(mandapamVideoRef.current, progress, 0.32, 0.5);
  const syncVenueVideo = (progress) => syncVideoSegment(venueVideoRef.current, progress, 0.5, 0.68);
  const syncWalkthroughVideo = (progress) => syncVideoSegment(walkthroughVideoRef.current, progress, 0.85, 1);
  const syncInteriorVideo = (progress) => syncVideoSegment(interiorVideoRef.current, progress, 1, 1.15);
  const syncInvitationVideo = (progress) => syncVideoSegment(invitationVideoRef.current, progress, 1.15, 1.3);

  const openMobileInvitation = () => {
    if (mobileInvitationOpen || invitationOpening) return;
    if (invitationOpenTimerRef.current) window.clearTimeout(invitationOpenTimerRef.current);
    setInvitationOpening(true);
    invitationOpenTimerRef.current = window.setTimeout(() => {
      setInvitationOpening(false);
      setMobileInvitationOpen(true);
      invitationOpenTimerRef.current = null;
    }, 550);
  };

  const closeMobileInvitation = () => {
    if (invitationOpenTimerRef.current) {
      window.clearTimeout(invitationOpenTimerRef.current);
      invitationOpenTimerRef.current = null;
    }
    setInvitationOpening(false);
    setMobileInvitationOpen(false);
  };

  useEffect(() => {
    const preventContextMenu = (event) => event.preventDefault();
    document.addEventListener("contextmenu", preventContextMenu);
    return () => document.removeEventListener("contextmenu", preventContextMenu);
  }, []);

  useEffect(() => {
    if (!mobileInvitationOpen) return;

    const scrollY = window.scrollY;
    lockedScrollProgressRef.current = getScrollProgress();
    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyPosition = body.style.position;
    const previousBodyTop = body.style.top;
    const previousBodyWidth = body.style.width;
    const previousBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";

    return () => {
      lockedScrollProgressRef.current = null;
      html.style.overflow = previousHtmlOverflow;
      body.style.position = previousBodyPosition;
      body.style.top = previousBodyTop;
      body.style.width = previousBodyWidth;
      body.style.overflow = previousBodyOverflow;
      window.scrollTo(0, scrollY);
    };
  }, [mobileInvitationOpen]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 1100 && (mobileInvitationOpen || invitationOpening)) {
        closeMobileInvitation();
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mobileInvitationOpen, invitationOpening]);

  useEffect(
    () => () => {
      if (invitationOpenTimerRef.current) window.clearTimeout(invitationOpenTimerRef.current);
    },
    []
  );

  useEffect(() => {
    const audio = getAudio();
    const tryStartMusic = () => {
      if (getScrollProgress() >= 1.3 || !audio.paused) return;
      audio.play().then(() => setMusicOn(true)).catch(handleMusicPlayError);
    };
    const onUserInteraction = (event) => {
      if (event.target instanceof Element && event.target.closest(".music-toggle-btn")) return;
      tryStartMusic();
    };

    window.addEventListener("pointerdown", onUserInteraction);
    window.addEventListener("keydown", onUserInteraction);
    window.addEventListener("touchend", onUserInteraction);
    tryStartMusic();

    return () => {
      window.removeEventListener("pointerdown", onUserInteraction);
      window.removeEventListener("keydown", onUserInteraction);
      window.removeEventListener("touchend", onUserInteraction);
      audio.pause();
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      if (scrollFrameRef.current !== null) return;
      scrollFrameRef.current = window.requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      const p = getScrollProgress();
      setScrollProgress(p);

      if (p >= 1.3 && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setMusicOn(false);
      }

      syncMandapamVideo(p);
      syncVenueVideo(p);
      syncWalkthroughVideo(p);
      syncInteriorVideo(p);
      syncInvitationVideo(p);
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (scrollFrameRef.current !== null) {
      window.cancelAnimationFrame(scrollFrameRef.current);
      scrollFrameRef.current = null;
      }
    };
  }, []);

  return React.createElement(
    React.Fragment,
    null,
    React.createElement(
      "button",
      {
        className: "music-toggle-btn",
        onClick: toggleMusic,
        type: "button",
        "aria-label": musicOn ? "Pause wedding music" : "Play wedding music",
        title: musicOn ? "Pause music" : "Play music",
      },
      musicOn ? "♫" : "▶"
    ),
    React.createElement(
      "div",
      { className: "falling-flowers", "aria-hidden": "true" },
      Array.from({ length: 14 }).map((_, i) =>
        React.createElement(
          "span",
          {
            key: i,
            className: "petal",
            style: {
              left: `${(i * 7.3) % 96}%`,
              animationDelay: `${(i * 0.6) % 5}s`,
              animationDuration: `${6 + (i % 4)}s`,
            },
          },
          i % 3 === 0 ? "🌸" : i % 3 === 1 ? "🌺" : "🌼"
        )
      )
    ),
    React.createElement(
      "section",
      { className: `overlay-layer layer-top ${scrollProgress < 0.16 ? "active" : ""}`, id: "layer-top" },
      React.createElement("p", { className: "mantra" }, "॥ శ్రీ గణేశాయ నమః ॥"),
      React.createElement("p", { className: "scroll-cue" }, "Scroll down to descend into the Temple ↓")
    ),
    React.createElement(
      "section",
      {
        className: `overlay-layer layer-reveal ${scrollProgress >= 0.16 && scrollProgress < 0.32 ? "active" : ""}`,
        id: "layer-reveal",
      },
      React.createElement(
        "div",
        { className: "reveal-card" },
        React.createElement("p", { className: "sub-label" }, "With the Blessings of Elders"),
        React.createElement(
          "h1",
          { className: "couple-title" },
          "RAJU ",
          React.createElement("span", { className: "weds" }, "WEDS"),
          " LALITHA"
        ),
        React.createElement("p", { className: "couple-te" }, "రాజు ❤️ లలిత"),
        React.createElement("p", { className: "bless-title" }, "Bless Them and Come to Their Wedding"),
        React.createElement("p", { className: "invite-note" }, "Cordially invite you to celebrate our sacred union")
      )
    ),
    React.createElement(
      "section",
      {
        className: `overlay-layer layer-mandapam ${scrollProgress >= 0.32 && scrollProgress < 0.5 ? "active" : ""}`,
        id: "layer-mandapam",
      },
      React.createElement("video", {
        ref: mandapamVideoRef,
        id: "mandapam-video",
        className: "mandapam-video",
        "data-src": "./assets/mandapam-entrance-fast.mp4",
        "data-mobile-src": "./assets/mandapam-entrance-mobile.mp4",
        muted: true,
        playsInline: true,
        preload: "none",
        onLoadedMetadata: () => syncMandapamVideo(getScrollProgress()),
      }),
      React.createElement("h2", { className: "mandapam-bless-title" }, "Bless Them and Come to Their Wedding")
    ),
    React.createElement(
      "section",
      {
        className: `overlay-layer layer-mandapam ${scrollProgress >= 0.5 && scrollProgress < 0.68 ? "active" : ""}`,
        id: "layer-venue",
      },
      React.createElement("video", {
        ref: venueVideoRef,
        id: "venue-video",
        className: "mandapam-video",
        "data-src": "./assets/venue-reveal-fast.mp4",
        "data-mobile-src": "./assets/venue-reveal-mobile.mp4",
        muted: true,
        playsInline: true,
        preload: "none",
        onLoadedMetadata: () => syncVenueVideo(getScrollProgress()),
      })
    ),
    React.createElement(
      "section",
      {
        className: `overlay-layer layer-final-hall ${scrollProgress >= 0.68 && scrollProgress < 0.85 ? "active" : ""}`,
        id: "layer-final-hall",
      },
      React.createElement("img", {
        src: "./assets/hall-interior.jpg",
        alt: "Wedding Hall Interior",
        className: "hall-bg-img",
      }),
      React.createElement(
        "div",
        { className: "hall-split-layout" },
        React.createElement(
          "div",
          {
            className: "couple-3d-stage",
            onPointerMove: (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const xNorm = (e.clientX - rect.left) / rect.width - 0.5;
              setCoupleRotY(xNorm * 50);
            },
            onPointerLeave: () => setCoupleRotY(0),
          },
          React.createElement("img", {
            src: "./assets/couple-pedestal.jpg",
            alt: "Raju and Lalitha",
            className: "couple-3d-rotating",
            style: { transform: `rotateY(${coupleRotY}deg)` },
          })
        ),
        React.createElement(
          "div",
          { className: "folded-card-stage" },
          React.createElement(
            "div",
            {
              className: `folded-card-3d ${cardUnfolded ? "unfolded" : ""}`,
              onClick: () => setCardUnfolded((prev) => !prev),
              role: "button",
              tabIndex: 0,
            },
            React.createElement(
              "div",
              { className: "folded-face folded-front" },
              React.createElement("div", { className: "maroon-ribbon" }, "|| Shree Ganeshaya Namah ||"),
              React.createElement("h2", { className: "invite-names" }, "Raju ❤️ Lalitha"),
              React.createElement("p", { className: "tap-unfold" }, "Touch / Click to Unfold 3D Card")
            ),
            React.createElement(
              "div",
              { className: "folded-face folded-inside" },
              React.createElement("div", { className: "maroon-ribbon" }, "Wedding Invitation"),
              React.createElement(
                "div",
                { className: "parchment-box" },
                React.createElement("p", null, React.createElement("strong", null, "Date : "), "15/12/2026 (Sunday)"),
                React.createElement("p", null, React.createElement("strong", null, "Time : "), "11:00 AM"),
                React.createElement("p", null, React.createElement("strong", null, "Venue : "), "Nani Gardens")
              ),
              React.createElement(
                "div",
                { className: "parchment-box" },
                React.createElement("p", null, React.createElement("strong", null, "Reception : "), "15/12/2026 • 6:00 PM"),
                React.createElement("p", null, React.createElement("strong", null, "Venue : "), "PGR Gardens")
              ),
              React.createElement("div", { className: "contact-pill" }, "Contact : 9899977900")
            )
          )
        )
      )
    ),
    React.createElement(
      "section",
      {
        className: `overlay-layer layer-walkthrough ${scrollProgress >= 0.85 && scrollProgress < 1 ? "active" : ""}`,
        id: "layer-walkthrough",
      },
      React.createElement("video", {
        ref: walkthroughVideoRef,
        className: "walkthrough-video",
        "data-src": "./assets/venue-walkthrough-fast.mp4",
        "data-mobile-src": "./assets/venue-walkthrough-mobile.mp4",
        muted: true,
        playsInline: true,
        preload: "none",
        "aria-label": "Camera walkthrough of the wedding venue",
        onLoadedMetadata: () => {
          syncWalkthroughVideo(getScrollProgress());
        },
      }),
      React.createElement(
        "aside",
        {
          className: `walkthrough-location-card ${showLocationCard ? "" : "is-hidden"}`,
          "aria-label": "Wedding venue location",
          "aria-hidden": !showLocationCard,
        },
        React.createElement("p", { className: "walkthrough-location-label" }, "Wedding Venue"),
        React.createElement("h2", { className: "walkthrough-location-title" }, "Nani A/C Gardens"),
        React.createElement("iframe", {
          className: "walkthrough-location-map",
          src: "https://maps.google.com/maps?q=Nani%20A%2FC%20Gardens&z=15&output=embed",
          title: "Map showing Nani A/C Gardens",
          loading: "lazy",
          referrerPolicy: "no-referrer-when-downgrade",
          tabIndex: showLocationCard ? 0 : -1,
        }),
        React.createElement(
          "a",
          {
            className: "walkthrough-directions-link",
            href: "https://www.google.com/maps/search/?api=1&query=Nani%20A%2FC%20Gardens",
            target: "_blank",
            rel: "noopener noreferrer",
            tabIndex: showLocationCard ? 0 : -1,
          },
          "Get directions ↗"
        )
      )
    ),
    React.createElement(
      "section",
      {
        className: `overlay-layer layer-next-movement ${scrollProgress >= 1 && scrollProgress < 1.15 ? "active" : ""}`,
        id: "layer-interior-walkthrough",
      },
      React.createElement("video", {
        ref: interiorVideoRef,
        className: "walkthrough-video",
        "data-src": "./assets/venue-interior-walkthrough-fast.mp4",
        "data-mobile-src": "./assets/venue-interior-walkthrough-mobile.mp4",
        muted: true,
        playsInline: true,
        preload: "none",
        "aria-label": "Camera walkthrough moving from the venue entrance toward the wedding stage",
        onLoadedMetadata: () => {
          syncInteriorVideo(getScrollProgress());
        },
      })
    ),
    React.createElement(
      "section",
      {
        className: `overlay-layer layer-invitation ${scrollProgress >= 1.15 && scrollProgress <= 1.3 ? "active" : ""}`,
        id: "layer-invitation",
      },
      React.createElement("video", {
        ref: invitationVideoRef,
        className: "walkthrough-video",
        "data-src": "./assets/wedding-invitation-scene-fast.mp4",
        "data-mobile-src": "./assets/wedding-invitation-scene-mobile.mp4",
        muted: true,
        playsInline: true,
        preload: "none",
        "aria-label": "Wedding couple and stage camera scene",
        onLoadedMetadata: () => {
          syncInvitationVideo(getScrollProgress());
        },
      }),
      React.createElement(
        "div",
        { className: "mobile-invitation-petals", "aria-hidden": "true" },
        ["🌸", "🌼", "🌺", "🌸", "🌼", "🌺"].map((petal, index) =>
          React.createElement("span", { key: index, className: "mobile-invitation-petal" }, petal)
        )
      ),
      React.createElement(
        "button",
        {
          className: `mobile-invitation-trigger${invitationOpening ? " is-opening" : ""}${mobileInvitationOpen ? " is-open" : ""}`,
          type: "button",
          onClick: openMobileInvitation,
          "aria-label": "Open wedding invitation",
          "aria-controls": "wedding-invitation-card",
          "aria-expanded": mobileInvitationOpen,
        },
        React.createElement(
          "svg",
          {
            className: "mobile-envelope-icon",
            viewBox: "0 0 96 72",
            "aria-hidden": "true",
          },
          React.createElement(
            "defs",
            null,
            React.createElement(
              "linearGradient",
              { id: "mobile-envelope-gold", x1: "0", y1: "0", x2: "0", y2: "1" },
              React.createElement("stop", { offset: "0%", stopColor: "#fff1bd" }),
              React.createElement("stop", { offset: "100%", stopColor: "#d49a32" })
            )
          ),
          React.createElement("rect", {
            x: "9",
            y: "13",
            width: "78",
            height: "52",
            rx: "7",
            fill: "url(#mobile-envelope-gold)",
            stroke: "#ffe7a0",
            strokeWidth: "2",
          }),
          React.createElement("path", {
            className: "mobile-envelope-flap",
            d: "M11 16 48 45 85 16 48 37Z",
            fill: "#f7d27b",
            stroke: "#9b6b20",
            strokeWidth: "2",
            strokeLinejoin: "round",
          }),
          React.createElement("path", {
            d: "m11 62 28-23m46 23L57 39",
            fill: "none",
            stroke: "#9b6b20",
            strokeWidth: "2",
            strokeLinecap: "round",
          }),
          React.createElement("circle", { cx: "48", cy: "47", r: "5", fill: "#7b1721", stroke: "#ffe7a0", strokeWidth: "1.5" })
        ),
        React.createElement("span", { className: "mobile-invitation-prompt" }, "Tap to Open Invitation")
      ),
      React.createElement(
        "aside",
        {
          className: `wedding-invitation-card${mobileInvitationOpen ? " mobile-open" : ""}`,
          id: "wedding-invitation-card",
          "aria-label": "Wedding invitation in Telugu and English",
        },
        React.createElement(
          "button",
          {
            className: "invitation-card-close",
            type: "button",
            onClick: closeMobileInvitation,
            "aria-label": "Close invitation",
          },
          "×"
        ),
        React.createElement(
          "div",
          { className: "invitation-card-content" },
          React.createElement("div", { className: "invitation-floral", "aria-hidden": "true" }, "🌿  🌹  🌼  🌹  🌿"),
          React.createElement(
            "svg",
            {
              className: "invitation-ganesha",
              viewBox: "0 0 72 72",
              role: "img",
              "aria-label": "Lord Ganesha",
            },
            React.createElement("circle", { className: "ganesha-aura", cx: "36", cy: "36", r: "32" }),
            React.createElement("path", {
              className: "ganesha-line",
              d: "M25 27c-7-10-17-10-18-3-1 7 6 13 17 13m23-10c7-10 17-10 18-3 1 7-6 13-17 13M27 27c0-10 4-16 9-16s9 6 9 16v8c0 5-4 9-9 10m-9-18c0-5 4-8 9-8s9 3 9 8m-14 9c2 2 4 3 6 3s4-1 6-3m-6 8v9c0 6 5 8 9 5 3-2 2-6-2-8-3-2-4-5-3-9m-10 0-5 8m20-8 5 8M32 25h.1m8-.1h.1M28 15l4-7 4 5 4-5 4 7",
            })
          ),
          React.createElement(
            "p",
            { className: "invitation-mantra" },
            "|| శ్రీ గణేశాయ నమః ||",
            React.createElement("br"),
            "|| OM GANESHAYA NAMAH ||"
          ),
          React.createElement("h2", { className: "invitation-heading" }, "WEDDING INVITATION"),
          React.createElement("p", { className: "invitation-telugu-heading" }, "శుభ వివాహ ఆహ్వానము"),
          React.createElement(
            "p",
            { className: "invitation-intro" },
            "With the blessings of the Almighty and our beloved elders, we cordially invite you and your family to celebrate the auspicious wedding ceremony of:"
          ),
          React.createElement(
            "div",
            { className: "invitation-couple" },
            React.createElement(
              "div",
              { className: "invitation-person" },
              React.createElement("p", { className: "invitation-section-label" }, "GROOM / వరుడు"),
              React.createElement("h3", null, "RAJU"),
              React.createElement("p", null, "Son of [ Groom's Father Name ] & [ Groom's Mother Name ]")
            ),
            React.createElement(
              "div",
              { className: "invitation-person" },
              React.createElement("p", { className: "invitation-section-label" }, "BRIDE / వధువు"),
              React.createElement("h3", null, "LALITHA"),
              React.createElement("p", null, "Daughter of [ Bride's Father Name ] & [ Bride's Mother Name ]")
            )
          ),
          React.createElement(
            "section",
            { className: "invitation-details" },
            React.createElement("h3", { className: "invitation-section-label" }, "WEDDING DETAILS / వివాహ వివరాలు"),
            React.createElement("p", null, React.createElement("strong", null, "Date / తేదీ: "), "15/12/2026"),
            React.createElement("p", null, React.createElement("strong", null, "Day / వారం: "), "[Wedding Day]"),
            React.createElement("p", null, React.createElement("strong", null, "Muhurtham / ముహూర్తం: "), "11:00 AM"),
            React.createElement("p", null, React.createElement("strong", null, "Venue / వేదిక: "), "Nani A/C Gardens"),
            React.createElement("p", null, React.createElement("strong", null, "Address / చిరునామా: "), "[Complete Address]")
          ),
          React.createElement(
            "section",
            { className: "invitation-telugu-message" },
            React.createElement("h3", { className: "invitation-section-label" }, "TELUGU INVITATION MESSAGE"),
            React.createElement(
              "p",
              null,
              "మా కుటుంబ సభ్యుల ఆశీస్సులతో జరగనున్న మా ఇంటి శుభకార్యమైన వివాహ మహోత్సవానికి మీరు మీ కుటుంబ సమేతంగా విచ్చేసి వధూవరులను ఆశీర్వదించి, మా ఆనందాన్ని పంచుకోవాలని మనస్ఫూర్తిగా ఆహ్వానిస్తున్నాము."
            )
          ),
          React.createElement(
            "div",
            { className: "invitation-families" },
            React.createElement("p", { className: "invitation-section-label" }, "WITH BEST COMPLIMENTS FROM"),
            React.createElement("p", null, "[ Groom's Family ]  •  [ Bride's Family ]")
          ),
          React.createElement(
            "div",
            { className: "invitation-closing" },
            React.createElement("p", null, "మీ రాకే మా ఆనందం"),
            React.createElement("p", null, "YOUR PRESENCE IS OUR BLESSING")
          ),
          React.createElement("div", { className: "invitation-lamps", "aria-hidden": "true" }, "🪔  ✦  🏺  ✦  🪔")
        )
      )
    ),
    React.createElement(
      "section",
      {
        className: `overlay-layer layer-ending ${scrollProgress >= 1.3 ? "active" : ""}`,
        id: "layer-ending",
      },
      React.createElement(
        "div",
        { className: "ending-panel" },
        React.createElement("div", { className: "floral-top", "aria-hidden": "true" }, "🌺 🌸 🌼 🌸 🌺"),
        React.createElement(
          "div",
          { className: "gallery-grid" },
          ["./assets/hall-interior.jpg", "./assets/couple-pedestal.jpg"].map((src, idx) =>
            React.createElement("img", {
              key: idx,
              src,
              alt: `Wedding Gallery ${idx + 1}`,
              className: "gallery-thumb",
              onClick: () => setLightboxSrc(src),
            })
          )
        ),
        React.createElement("h2", { className: "ending-title" }, "WEDDING VENUE & DIRECTIONS"),
        React.createElement("p", { className: "ending-sub" }, "Nani Gardens (Wedding) • PGR Gardens (Reception)"),
        React.createElement(
          "a",
          {
            className: "map-btn",
            href: "https://www.google.com/maps/search/?api=1&query=Nani+Gardens",
            target: "_blank",
            rel: "noopener noreferrer",
          },
          "📍 Get Google Maps Directions"
        ),
        React.createElement("p", { className: "ending-contact" }, "Contact : 9899977900"),
        React.createElement(
          "div",
          { className: "ending-note" },
          "శుభం • With Love & Blessings from Both Families"
        ),
        React.createElement("p", { className: "ending-thanks" }, "Thank You for Being Part of Our Celebration!"),
        React.createElement("div", { className: "floral-bottom", "aria-hidden": "true" }, "🌸 🌺 🌼 🌺 🌸")
      )
    ),
    React.createElement("div", { className: "scroll-spacer", "aria-hidden": "true" }),
    React.createElement("div", { className: "scroll-extension", "aria-hidden": "true" }),
    lightboxSrc &&
      React.createElement(
        "div",
        { className: "lightbox-backdrop", onClick: () => setLightboxSrc(null) },
        React.createElement("img", { src: lightboxSrc, alt: "Opened Gallery Photo", className: "lightbox-img" }),
        React.createElement("span", { className: "lightbox-close" }, "✕ Close")
      )
  );
}

createRoot(document.getElementById("root")).render(React.createElement(App));
