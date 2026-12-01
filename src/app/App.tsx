import { Aperture, Droplets, FlaskConical, Frame, LibraryBig, Sun, Wrench } from 'lucide-react'
import {
  BenchDiagram, CheckList, CollectionShelf, DevelopedCanvas, PaperCanvas,
  PlateControls, ShutterControls, shutterSegments, shutterSeconds,
} from '../features/optics'
import { useDarkroom } from './useDarkroom'
import type { LabelReadout } from '../features/optics/ui/viewTypes'

const PHASES: Record<string, string> = {
  ready: '待曝光', exposing: '曝光中', exposed: '已曝光 · 待冲洗', rinsing: '冲洗显影中', developed: '已显影',
}

export function App() {
  const room = useDarkroom()
  const showingPrint = room.sheet && (room.phase === 'exposed' || room.phase === 'rinsing' || room.phase === 'developed')
  const labels: LabelReadout[] = room.sheet?.labels.map(l => ({
    id: l.id, name: l.text, text: l.text,
    center: l.center, width: l.width, height: l.height,
    clarity: l.clarity, blue: l.blue, margin: l.margin,
    corner: l.corner, blur: 0, cropped: l.cropped,
  })) ?? [
    { id: room.report.near.label.objectId, name: room.report.near.label.text, text: room.report.near.label.text, center: [room.report.near.point.u, room.report.near.point.v], width: room.report.near.width, height: room.report.near.height, clarity: room.report.near.clarity, blue: room.report.near.plaqueDensity, margin: room.report.near.margin, corner: room.report.near.corner, blur: room.report.near.blur.total, cropped: !room.report.near.onPaper },
    { id: room.report.far.label.objectId, name: room.report.far.label.text, text: room.report.far.label.text, center: [room.report.far.point.u, room.report.far.point.v], width: room.report.far.width, height: room.report.far.height, clarity: room.report.far.clarity, blue: room.report.far.plaqueDensity, margin: room.report.far.margin, corner: room.report.far.corner, blur: room.report.far.blur.total, cropped: !room.report.far.onPaper },
  ]
  const currentSegments = room.sheet?.segments ?? shutterSegments(room.shutter).segments
  const gap = currentSegments.find(s => !s.visible)
  const visible = currentSegments.filter(s => s.visible).length
  const totalSeconds = shutterSeconds(room.shutter)

  return <>
    <header className="masthead">
      <div className="brand"><Aperture size={26} /><span>针孔蓝晒台</span></div>
      <nav aria-label="工作区"><a href="#bench" className="on"><Frame size={15} />印相台</a><a href="#collection"><LibraryBig size={15} />作品册</a></nav>
      <span className="lab-label"><FlaskConical size={15} /> PINHOLE CYANOTYPE</span>
    </header>
    <main>
      <div className="work-title" id="bench">
        <h1>桌面远近同框</h1>
        <span className="status" role="status">{PHASES[room.phase]}</span>
        <span className={`verdict ${room.report.feasible ? 'pass' : 'halt'}`} aria-live="polite">
          {room.report.feasible ? '孔板与快门可同时成立' : `${room.failed.length} 项判据未达`}
        </span>
      </div>

      <div className="workbench">
        <section className="scene-panel" aria-labelledby="scene-title">
          <div className="panel-heading"><span className="sequence">01</span><h2 id="scene-title">静物与绕行标线</h2><Wrench size={16} /></div>
          <ul className="scene-list">
            {room.scene.objects.map(object => <li key={object.id}>
              <span className="scene-name">{object.name}</span>
              <span className="scene-note">{object.note}</span>
            </li>)}
          </ul>
          <BenchDiagram config={room.config} ring={room.ring} />
          <div className="scene-legend">
            <span><i className="dot near" />近景</span>
            <span><i className="dot far" />远景</span>
            <span><i className="dot wire" />标线圆环</span>
          </div>
        </section>

        <section className="paper-station" aria-labelledby="paper-title">
          <div className="panel-heading"><span className="sequence">02</span><h2 id="paper-title">感光纸</h2>
            <span className="paper-size">150 × 200 mm</span></div>
          <div className="paper-bed">
            <div className="paper-border">
              {showingPrint
                ? <DevelopedCanvas sheet={room.sheet!} progress={room.phase === 'exposed' ? 0.02 : room.progress} />
                : <PaperCanvas
                  sheet={room.sheet}
                  config={room.config}
                  ring={room.ring}
                  labels={labels}
                  segments={currentSegments}
                  progress={room.progress}
                  developed={false}
                  showTrace={!room.locked}
                  showCrops
                  selectedLabel={null}
                  onSelectLabel={() => {}} />}
            </div>
          </div>
          <div className="paper-caption">
            <span>竖幅 · {room.scene.objects.length} 件静物 · 1 条绕行标线</span>
            <span>{showingPrint ? `纸负片 · ${room.phase === 'developed' ? '已显影' : '冲洗中'}` : '接触印相位'}</span>
          </div>
          <div className="paper-readout">
            <span className={`chip ${visible === 2 && gap ? 'ok' : 'bad'}`}>标线 {visible} 段</span>
            <span className={`chip ${gap ? 'ok' : 'bad'}`}>遮挡间隔 {gap ? `${gap.angle.toFixed(0)}°` : '—'}</span>
            <span className={`chip ${gap && Math.abs((currentSegments[0]?.from ?? 0) - gap.from) > 0 ? 'ok' : 'bad'}`}>前后两段位置 {currentSegments.map(s => s.visible ? `${s.from.toFixed(0)}→${s.to.toFixed(0)}` : '口').join(' / ')}</span>
          </div>
        </section>

        <aside className="bench-controls" aria-label="暗房控制">
          <section className="exposure-desk" aria-labelledby="exposure-title">
            <div className="panel-heading"><span className="sequence">03</span><h2 id="exposure-title">曝光与冲洗</h2><Sun size={16} /></div>
            <div className="exposure-summary">
              <span>窗长 {totalSeconds.toFixed(1)} s</span>
              <span>补光 {room.shutter.fillStrength > 0 ? `${room.shutter.fillStrength.toFixed(2)} 档` : '关'}</span>
            </div>
            <div className="exposure-actions">
              <button type="button" className="primary" disabled={room.locked || room.phase === 'rinsing'} onClick={room.exposeSheet}>
                <Sun size={15} />{room.sheet ? '重新曝光' : '曝光'}
              </button>
              <button type="button" className="secondary" disabled={!room.sheet || room.phase !== 'exposed' || room.locked} onClick={room.rinseSheet}>
                <Droplets size={15} />冲洗显影
              </button>
            </div>
            <div className="progress-row"><progress aria-label="冲洗进度" value={room.progress} max={1} /><span>{Math.round(room.progress * 100)}%</span></div>
          </section>

          <PlateControls config={room.config} locked={room.locked} patchPlate={room.patchPlate} />
          <ShutterControls config={room.config} locked={room.locked} patchShutter={room.patchShutter} />

          {room.suggestion && <div className={`suggestion ${room.suggestion.feasible ? 'ok' : 'bad'}`}>
            <p>{room.suggestion.feasible
              ? `可行组合：孔 ${room.suggestion.candidate.plate.aperture.toFixed(2)} mm · 距 ${room.suggestion.candidate.plate.distance} mm · 偏心 ${room.suggestion.candidate.plate.offsetX}/${room.suggestion.candidate.plate.offsetY} mm · 斜 ${room.suggestion.candidate.plate.tilt}° · 窗 ${Math.round(room.suggestion.candidate.shutter.open)}°+${Math.round(room.suggestion.candidate.shutter.span)}°`
              : '就近找不到同时成立的组合，需要放宽某个判据。'}</p>
            <button type="button" className="secondary" disabled={!room.suggestion.feasible || room.locked} onClick={room.adoptSuggestion}>采用这组孔板与快门</button>
          </div>}
        </aside>

        <CheckList checks={room.report.checks} feasible={room.report.feasible} onSolve={room.askSolver} solved={Boolean(room.suggestion)} locked={room.locked} />

        <CollectionShelf
          prints={room.collection.prints}
          compared={room.collection.compared}
          ready={room.phase === 'developed'}
          locked={room.locked}
          error={room.collection.error}
          save={room.savePrint}
          remove={room.collection.remove}
          compare={room.collection.compare}
          restore={room.restore}
        />
      </div>
    </main>
  </>
}
