import { useEffect, useState } from 'react'
import type { ExposedSheet, ExposureRecipe, PlateConfig, ShutterConfig } from '../shared/document'
import {
  DEFAULT_BENCH, SCENE, TARGETS, evaluate, markerRing, solve,
  type BenchConfig, type Check,
} from '../features/optics/model/physics'
import { expose } from '../features/optics/lib/render'
import { sheetImage } from '../features/optics/lib/develop'
import { useCollection } from '../features/collection/model/useCollection'

export type Phase = 'ready' | 'exposing' | 'exposed' | 'rinsing' | 'developed'

export interface SolveRun {
  candidate: BenchConfig
  checks: Check[]
  feasible: boolean
}

export function useDarkroom() {
  const [plate, setPlate] = useState<PlateConfig>(DEFAULT_BENCH.plate)
  const [shutter, setShutter] = useState<ShutterConfig>(DEFAULT_BENCH.shutter)
  const [sheet, setSheet] = useState<ExposedSheet | null>(null)
  const [phase, setPhase] = useState<Phase>('ready')
  const [progress, setProgress] = useState(0)
  const [suggestion, setSuggestion] = useState<SolveRun | null>(null)
  const collection = useCollection()

  const config: BenchConfig = { plate, shutter }
  const report = evaluate(config)
  const locked = phase === 'exposing' || phase === 'rinsing'

  useEffect(() => {
    if (phase !== 'rinsing') return
    const started = performance.now()
    const timer = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - started) / 2600)
      setProgress(p)
      if (p >= 1) {
        window.clearInterval(timer)
        setPhase('developed')
      }
    }, 50)
    return () => window.clearInterval(timer)
  }, [phase])

  function patchPlate(patch: Partial<PlateConfig>) {
    if (locked) return
    setPlate(current => ({ ...current, ...patch }))
    setSheet(null); setPhase('ready'); setProgress(0); setSuggestion(null)
  }

  function patchShutter(patch: Partial<ShutterConfig>) {
    if (locked) return
    setShutter(current => ({ ...current, ...patch }))
    setSheet(null); setPhase('ready'); setProgress(0); setSuggestion(null)
  }

  function exposeSheet() {
    const next = expose({ plate, shutter })
    setSheet(next)
    setPhase('exposed')
    setProgress(0)
  }

  function rinseSheet() {
    if (!sheet) return
    setProgress(0)
    setPhase('rinsing')
  }

  function askSolver() {
    const candidate = solve({ plate, shutter })
    const checks = evaluate(candidate).checks
    setSuggestion({ candidate, checks, feasible: checks.every(c => c.ok) })
  }

  function adoptSuggestion() {
    if (!suggestion) return
    setPlate(suggestion.candidate.plate)
    setShutter(suggestion.candidate.shutter)
    setSheet(null); setPhase('ready'); setProgress(0); setSuggestion(null)
  }

  function restore(recipe: ExposureRecipe) {
    setPlate(recipe.plate)
    setShutter(recipe.shutter)
    setSheet(null); setPhase('ready'); setProgress(0); setSuggestion(null)
  }

  function savePrint(title: string) {
    if (!sheet || phase !== 'developed') return false
    return collection.save({ plate: sheet.plate, shutter: sheet.shutter }, sheetImage(sheet), title)
  }

  const labels = sheet?.labels ?? report
  const segments = sheet?.segments ?? null

  return {
    plate, shutter, config, report, sheet, phase, progress,
    suggestion, labels, segments,
    collection, locked,
    patchPlate, patchShutter, exposeSheet, rinseSheet, askSolver, adoptSuggestion, restore, savePrint,
    ring: markerRing(config, 360),
    targets: TARGETS,
    scene: SCENE,
    failed: report.checks.filter(c => !c.ok),
  }
}
