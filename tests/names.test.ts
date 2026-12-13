import { afterEach, expect, it } from 'vitest'
import { currentNames, installNames, namesCSV, readNames } from '../src/names'
import { defaultSchools, schools } from '../src/schools'

afterEach(() => installNames(defaultSchools))

it('round-trips the entire fictional roster with stable IDs', () => {
  expect(schools).toHaveLength(138)
  expect(new Set(schools.map((s) => s.id)).size).toBe(138)
  expect(readNames(namesCSV(schools))).toEqual(currentNames())
})

it('imports a reordered subset and escapes quoted names and commas', () => {
  const draft = readNames('\ufeffname,id\r\n"Coast, ""Bay""",OH01\r\n北部大学,or01')
  expect(draft[0]).toMatchObject({ name: '北部大学', abbr: '北部大' })
  expect(draft[1]).toMatchObject({ name: 'Coast, "Bay"', abbr: 'CB' })
  expect(draft.slice(2)).toEqual(currentNames().slice(2))
  expect(readNames(namesCSV(draft))).toEqual(draft)
  expect(schools).toEqual(defaultSchools)
})

it('renames a conference without changing membership, ratings or location', () => {
  const draft = readNames(
    'id;name;conference;abbr;city;rating\nOR01;Emerald Coast;Lakes;emc;Elsewhere;1',
  )
  installNames(draft)
  expect(schools[0]).toEqual({ ...defaultSchools[0], name: 'Emerald Coast', abbr: 'EMC', conf: 'Lakes' })
  expect(schools[1].conf).toBe('Lakes')
  expect(schools.find((s) => s.id === 'AL01')?.conf).toBe('Southern Crown')
  expect(defaultSchools[0].name).toBe('Cascade Valley')
  expect(readNames('id\tname\nAL01\tStone Hill')[0]).toEqual(draft[0])
})

it.each([
  'OR01,New School\nOR01,Other School',
  'XX00,Missing',
  'OR01,"Bad quote',
  'OR01,one,two',
  'OR01,',
  'OR01,=1+1',
  'OR01,olentangy State',
  'OR01,' + 'a'.repeat(41),
])('rejects invalid or unsafe records without applying changes (%s)', (data) => {
  expect(() => readNames('id,name\n' + data)).toThrow()
  expect(schools).toEqual(defaultSchools)
})

it('rejects inconsistent conference labels', () => {
  expect(() => readNames('id,name,conference\nOR01,New School,West\nOH01,Other School,East')).toThrow()
  expect(() => readNames('id,name,conference\nOR01,New School,Southern Crown')).toThrow()
})
