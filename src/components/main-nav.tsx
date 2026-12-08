import { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Icon } from './ui';

const TABS = [
  { to: '/map', label: 'Map', icon: 'map' },
  { to: '/passport', label: 'Passport', icon: 'book_2' },
  { to: '/explore', label: 'Explore', icon: 'explore' },
  { to: '/trips', label: 'Trips', icon: 'luggage' },
  { to: '/friends', label: 'Friends', icon: 'group' },
];

/**
 * The five main sections. A highlight slides to the selected one (bottom bar on phones, in the
 * header on wide screens). Diary lives inside Trips; Profile opens from the avatar.
 */
export function MainNav() {
  const { pathname } = useLocation();
  const list = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  // The first placement is instant; later changes slide.
  const [slide, setSlide] = useState(false);
  const active = TABS.findIndex((tab) => pathname === tab.to || pathname.startsWith(`${tab.to}/`) || (tab.to === '/trips' && pathname.startsWith('/diary')));

  useLayoutEffect(() => {
    const measure = () => {
      const item = active >= 0 ? list.current?.children[active + 1] as HTMLElement | undefined : undefined;
      setPill(item ? { left: item.offsetLeft, width: item.offsetWidth } : null);
    };
    measure();
    // Tabs change width when the icon font arrives or the window resizes: measure again then.
    const observer = new ResizeObserver(measure);
    for (const child of Array.from(list.current?.children ?? [])) observer.observe(child);
    void document.fonts?.ready.then(measure);
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setSlide(true)));
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [active]);

  return (
    <nav className="main-nav" aria-label="Main">
      <div className="main-nav-items" ref={list}>
        <span className={`nav-pill ${slide ? 'slide' : ''}`} aria-hidden="true"
          style={pill ? { transform: `translateX(${pill.left}px)`, width: pill.width, opacity: 1 } : { opacity: 0 }} />
        {TABS.map((tab, index) => (
          <NavLink key={tab.to} to={tab.to} className={`tab ${index === active ? 'active' : ''}`} aria-current={index === active ? 'page' : undefined}>
            <Icon name={tab.icon} />
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
