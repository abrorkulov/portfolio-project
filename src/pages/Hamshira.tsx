import { useState } from 'react'
import { common, hamshiraPage as page } from '../data/pages'
import type { Entry } from '../data/projects'
import { Cover, Ending, Spread, ground, useSteps } from './parts'

const Phone = ({ id, alt = '' }: { id: string; alt?: string }) => (
  <img src={`/work/hamshira/${id}.webp`} alt={alt} width={600} height={1299} decoding="async" />
)

function Journey() {
  const { ref, step, jump } = useSteps(page.steps.length)
  return (
    <section ref={ref} className="journey" style={{ height: `${page.steps.length * 80 + 60}vh` }}>
      <div className="journey-view" style={ground('#e3f4f2', '#063f3d')} data-bar>
        <h2 className="display">{page.journey}</h2>
        <ol>
          {page.steps.map((item, i) => (
            <li key={item.shot} data-on={i === step ? '' : undefined}>
              <button
                type="button"
                onClick={() => jump(i)}
                aria-current={i === step ? 'step' : undefined}
              >
                <b>
                  {i + 1}. {item.who}
                </b>
                <span>{item.text}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="journey-phone">
          {page.steps.map((item, i) => (
            <div key={item.shot} data-at={i === step ? 'on' : i < step ? 'past' : 'next'}>
              <Phone id={item.shot} alt={i === step ? `${item.who}: ${item.text}` : ''} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Scripts() {
  const [lang, setLang] = useState(0)
  return (
    <div className="scripts">
      <p className="buttons">
        {page.langs.map((name, i) => (
          <button
            key={name}
            type="button"
            className="button"
            aria-pressed={i === lang}
            onClick={() => setLang(i)}
          >
            {name}
          </button>
        ))}
      </p>
      <ul lang={page.langCodes[lang]}>
        {page.lines.map((line) => (
          <li key={line[0]}>
            <span key={lang}>
              {[...line[lang]].map((letter, i) => (
                <i key={i} style={{ animationDelay: `${i * 14}ms` }}>
                  {letter}
                </i>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function HamshiraPage({ project }: { project: Entry }) {
  return (
    <>
      <Cover project={project} note={common.demo}>
        <div className="cover-phones">
          <Phone id="services" alt="The list of services with prices, in Uzbek" />
          <Phone id="home" alt="The patient’s home screen with an active order, in Uzbek" />
        </div>
      </Cover>
      <Journey />
      <Spread id="scripts" bg="#d9481f" fg="#ffffff" title={page.scripts} text={page.scriptsText}>
        <Scripts />
      </Spread>
      <Spread id="admin" bg="#0b7a75" fg="#ffffff" title={page.admin} text={page.adminText}>
        <img
          className="shot"
          src="/work/hamshira/admin.webp"
          alt={page.adminAlt}
          width={1400}
          height={875}
          loading="lazy"
        />
      </Spread>
      <Ending project={project} />
    </>
  )
}
