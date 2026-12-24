'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Brush,
  Cloud,
  Layers3,
  LockKeyhole,
  UsersRound,
} from 'lucide-react';
import JoinRoomDialog from '@/components/join-room-dialog';

const features = [
  {
    icon: LockKeyhole,
    title: 'Yours, by default',
    description:
      'Open workspace right away. Your personal drawings stay in this browser.',
    color: 'bg-[#dfc76a]/10 text-[#dfc76a]',
  },
  {
    icon: UsersRound,
    title: 'Better together',
    description:
      'Open a room, invite your people, and see ideas take shape in real time.',
    color: 'bg-[#83bda1]/10 text-[#83bda1]',
  },
  {
    icon: Layers3,
    title: 'Just the essentials',
    description:
      'Friendly tools, thoughtful colors, and no complicated setup in your way.',
    color: 'bg-[#aa8fbd]/10 text-[#aa8fbd]',
  },
];

export default function Home() {
  const [joinOpen, setJoinOpen] = useState(false);
  const closeJoin = useCallback(() => setJoinOpen(false), []);

  return (
    <main className="min-h-screen overflow-hidden bg-[#171613] text-[#f4f0e8]">
      <header className="mx-auto flex h-[76px] max-w-7xl items-center justify-between border-b border-[#37352e] px-5 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          aria-label="Draft home"
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#dfc76a] text-[#171613] shadow-sm shadow-black/20">
            <Brush className="h-5 w-5" />
          </span>
          <span className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight">Draft</span>
            <span className="hidden text-xs font-medium text-[#827d72] sm:inline">
              collaborative canvas
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/workspace"
            className="rounded-xl px-3 py-2 text-sm font-medium text-[#c4c0b7] transition-colors hover:bg-[#292721] hover:text-white sm:px-4"
          >
            My workspace
          </Link>
          <button
            type="button"
            onClick={() => setJoinOpen(true)}
            className="rounded-xl border border-[#454238] bg-[#292721] px-3.5 py-2.5 text-sm font-semibold text-[#f4f0e8] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5a5649] hover:bg-[#343229] sm:px-4"
          >
            Collaborate
          </button>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dfc76a]/20 bg-[#dfc76a]/10 px-3.5 py-2 text-xs font-semibold text-[#dfc76a] shadow-sm shadow-black/20">
            <span className="h-2 w-2 rounded-full bg-[#dfc76a]" />A little space
            for big ideas
          </div>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.06] tracking-[-0.055em] text-[#f4f0e8] sm:text-6xl lg:text-[4.5rem]">
            Make room
            <br />
            for <span className="text-[#dfc76a]">ideas.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-[#aaa497] sm:text-lg sm:leading-8">
            A calm, colorful canvas for the things you&apos;re still figuring
            out. Sketch solo, or bring your team along.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/workspace"
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#dfc76a] px-5 py-3.5 text-sm font-semibold text-[#171613] shadow-lg shadow-black/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ecd981] hover:shadow-xl"
            >
              Open a canvas
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#454238] bg-[#201f1b] px-5 py-3.5 text-sm font-semibold text-[#e2ded5] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5a5649] hover:bg-[#292721]"
            >
              Draw together
              <UsersRound className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-7 flex items-center gap-2 text-xs font-medium text-[#827d72]">
            <LockKeyhole className="h-3.5 w-3.5" />
            No setup needed · Your private canvas stays in your browser
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[620px]">
          <div className="absolute -left-7 top-16 h-40 w-40 rounded-full bg-[#dfc76a]/10 blur-3xl" />
          <div className="absolute -right-6 bottom-8 h-44 w-44 rounded-full bg-[#83bda1]/10 blur-3xl" />
          <div className="relative rotate-[1deg] rounded-[26px] border border-[#37352e] bg-[#201f1b] p-3 shadow-[0_28px_90px_-40px_rgba(0,0,0,0.8)] transition-transform duration-500 hover:rotate-0 sm:p-4">
            <div className="flex items-center justify-between border-b border-[#37352e] px-2 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#e58b7d]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#dfc76a]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#83bda1]" />
              </div>
              <span className="rounded-full bg-[#292721] px-3 py-1 text-[11px] font-medium text-[#aaa497]">
                a fresh start
              </span>
              <Cloud className="h-4 w-4 text-[#827d72]" />
            </div>

            <div className="relative aspect-[1.35] overflow-hidden rounded-2xl bg-[#171613] [background-image:radial-gradient(#39372f_1px,transparent_1px)] [background-size:18px_18px]">
              <div className="absolute left-[12%] top-[15%] rounded-full bg-[#dfc76a]/10 px-3 py-1.5 text-xs font-medium text-[#dfc76a]">
                little idea
              </div>
              <svg
                viewBox="0 0 600 390"
                className="absolute inset-0 h-full w-full"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M170 134c-25-48 53-73 83-34 25-41 88-15 69 29 44 14 31 69-15 70H183c-39-1-51-45-13-65Z"
                  stroke="#dfc76a"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="m212 180 33 49 34-49"
                  stroke="#dfc76a"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M330 112c35-13 68 13 61 47 36 10 39 61 0 72-26 8-77 0-88-26-12-29 5-49 27-54-10-17-10-31 0-39Z"
                  stroke="#d99b62"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M121 277c40-10 77-11 110 0m-90 23c27-7 54-7 82 0"
                  stroke="#83bda1"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="m410 242 4 14 14 4-14 4-4 14-4-14-14-4 14-4 4-14Z"
                  fill="#e58b7d"
                />
                <circle cx="465" cy="142" r="7" fill="#aa8fbd" />
                <circle cx="135" cy="205" r="5" fill="#d99b62" />
                <path
                  d="M254 275c38-19 73-19 107 0"
                  stroke="#aa8fbd"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-xl border border-[#37352e] bg-[#201f1b]/95 p-2 shadow-lg shadow-black/30 backdrop-blur">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#dfc76a] text-[#171613]">
                  <Brush className="h-4 w-4" />
                </span>
                <span className="h-8 w-8 rounded-lg border border-[#454238] bg-[#292721] p-2">
                  <span className="block h-full w-full rounded-sm bg-[#aaa497]" />
                </span>
                <span className="h-8 w-8 rounded-lg border border-[#454238] bg-[#292721] p-2">
                  <span className="mt-1 block h-1 w-full rounded-full bg-[#dfc76a]" />
                </span>
              </div>
              <div className="absolute bottom-5 right-5 flex -space-x-2">
                {['bg-[#e58b7d]', 'bg-[#dfc76a]', 'bg-[#83bda1]'].map(
                  (avatarColor, index) => (
                    <span
                      key={avatarColor}
                      className={`grid h-8 w-8 place-items-center rounded-full border-2 border-[#171613] text-[10px] font-semibold text-[#171613] ${avatarColor}`}
                      aria-label={`Collaborator ${index + 1}`}
                    >
                      {['A', 'M', 'J'][index]}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 -right-2 inline-flex items-center gap-2 rounded-xl border border-[#37352e] bg-[#201f1b] px-3.5 py-2.5 text-xs font-medium text-[#c4c0b7] shadow-lg shadow-black/30 sm:-right-5">
            <span className="h-2 w-2 rounded-full bg-[#83bda1]" />
            Made for happy accidents
          </div>
        </div>
      </section>

      <section className="border-t border-[#37352e] bg-[#201f1b]/60">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#dfc76a]">
                The good stuff
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#f4f0e8] sm:text-3xl">
                Simple by design.
              </h2>
            </div>
            <Link
              href="/draw"
              className="group hidden items-center gap-1.5 text-sm font-semibold text-[#aaa497] transition-colors hover:text-[#dfc76a] sm:inline-flex"
            >
              Start sketching
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description, color }) => (
              <article
                key={title}
                className="group rounded-2xl border border-[#37352e] bg-[#201f1b] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#514d40] hover:bg-[#292721] hover:shadow-lg hover:shadow-black/30 sm:p-6"
              >
                <span
                  className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-[#f4f0e8]">
                  {title}
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#aaa497]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {joinOpen && <JoinRoomDialog onClose={closeJoin} />}
    </main>
  );
}
