import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Sparkles, Flower2, Heart, Film, Globe } from 'lucide-react';
import './MobileFloatingNav.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const NAV_ITEMS = [
  { id: 'OPENING_DEDICATION', label: 'Beginning', Icon: Sparkles },
  { id: 'PROPOSAL', label: 'The Rose', Icon: Flower2 },
  { id: 'ENDING_DEDICATION', label: 'Love Letter', Icon: Heart },
  { id: 'REPLAY', label: 'Our Story', Icon: Film },
  { id: 'OUR_LITTLE_WORLD', label: 'Our World', Icon: Globe },
];

export default function MobileFloatingNav({ currentStage, onNavigate }) {
  const rootRef = useRef(null);
  const pillRef = useRef(null);
  const itemRefs = useRef([]);
  const [activeId, setActiveId] = useState(currentStage || 'OPENING_DEDICATION');
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (currentStage) {
      setActiveId(currentStage);
    }
    setIsExpanded(false);
  }, [currentStage]);

  useEffect(() => {
    const root = rootRef.current;
    const pill = pillRef.current;
    const items = itemRefs.current.filter(Boolean);
    if (!root || !pill || items.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let mm;
    const rafId = requestAnimationFrame(() => {
      mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        if (prefersReduced) {
          gsap.set(pill, { opacity: 1, scale: 1 });
          gsap.set(items, { opacity: 1 });
          return;
        }

        gsap.set(pill, {
          opacity: 0,
          x: -36,
          width: 10,
          height: 10,
          padding: 0,
          backgroundColor: '#ff6a00',
          borderColor: '#ff6a00',
          pointerEvents: 'none',
        });
        gsap.set(items, { opacity: 0, y: 6 });
        const labels = pill.querySelectorAll('.mfn-label');
        gsap.set(labels, { opacity: 0, x: -4 });

        const enterTl = gsap.timeline({ paused: true });
        enterTl
          // 01 Enter: tiny orange dot slides in from left
          .to(pill, {
            opacity: 1,
            x: 0,
            duration: 0.45,
            ease: 'power2.out',
          })
          // 02 Morph: dot stretches horizontally into a small capsule
          .to(pill, {
            width: 44,
            height: 24,
            backgroundColor: 'rgba(255, 106, 0, 0.14)',
            borderColor: 'rgba(255, 106, 0, 0.85)',
            duration: 0.45,
            ease: 'power2.inOut',
          })
          // 03 Evolve: capsule grows vertically into the glassmorphism navigation pill
          .to(pill, {
            width: 42,
            height: 206,
            padding: '10px 8px',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            borderColor: '#ff6a00',
            duration: 0.65,
            ease: 'power3.inOut',
          })
          // 04-05 Reveal & Build: icons appear sequentially
          .to(
            items,
            {
              opacity: 1,
              y: 0,
              stagger: 0.1,
              duration: 0.28,
              ease: 'power2.out',
            },
            '-=0.12'
          )
          // Enable pointer events as soon as icons are visible
          .set(pill, { pointerEvents: 'auto' })
          // 06 Full Reveal: expand pill horizontally & reveal all section names
          .to(pill, {
            width: 158,
            borderRadius: 20,
            padding: '10px 12px',
            duration: 0.45,
            ease: 'power3.out',
          })
          .to(
            labels,
            {
              opacity: 1,
              x: 0,
              stagger: 0.03,
              duration: 0.3,
              ease: 'power2.out',
            },
            '-=0.25'
          )
          // Brief hold so visitors see the menu labels
          .to({}, { duration: 1.2 })
          // Retract back to compact icon-only pill
          .to(labels, {
            opacity: 0,
            x: -4,
            duration: 0.25,
            ease: 'power2.in',
          })
          .to(
            pill,
            {
              width: 42,
              borderRadius: 26,
              padding: '10px 8px',
              duration: 0.42,
              ease: 'power3.inOut',
            },
            '-=0.1'
          )
          // Settle: enable pointer events & clear inline props so CSS hover works cleanly
          .set(pill, { pointerEvents: 'auto', clearProps: 'width,padding,borderRadius' })
          .set(labels, { clearProps: 'opacity,transform' });

        enterTl.play();
      });
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (mm) mm.revert();
    };
  }, []);

  const handleItemClick = (item) => {
    setActiveId(item.id);
    setIsExpanded(false);
    onNavigate?.(item.id);
  };

  return (
    <nav ref={rootRef} className="mfn-root" aria-label="Desktop floating section navigation">
      <div
        ref={pillRef}
        className={`mfn-pill ${isExpanded ? 'is-expanded' : ''}`}
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
      >
        {NAV_ITEMS.map((item, idx) => {
          const { id, label, Icon } = item;
          return (
            <button
              key={id}
              ref={(el) => (itemRefs.current[idx] = el)}
              type="button"
              className={`mfn-item ${activeId === id ? 'is-active' : ''}`}
              onClick={() => handleItemClick(item)}
              aria-label={label}
            >
              <span className="mfn-icon">
                <Icon size={17} strokeWidth={1.75} />
              </span>
              <span className="mfn-label">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
