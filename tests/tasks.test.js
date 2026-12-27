import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCard, progress, readBoard } from '../src/board/tasks.js';

const task = {
  id: 'a',
  title: 'Header',
  stage: 'In progress',
  person: 'Front-end',
  revision: false,
  week: 2,
  label: 'UI',
  text: '',
  link: '',
};
const second = { ...task, id: 'b', person: ' front-end ' };

test('Only one current task per person unless a teacher asks for revisions', () => {
  assert.ok(validateCard(second, [task]));
  assert.equal(validateCard({ ...second, revision: true }, [task]), '');
  assert.ok(
    validateCard({ ...second, id: 'c', revision: true }, [task, { ...second, revision: true }]),
  );
  assert.equal(validateCard({ ...second, person: 'QA' }, [task]), '');
  assert.equal(validateCard(task, [task]), '');
  assert.ok(validateCard({ ...task, person: '' }, []));
});

test('Materials do not count as tasks', () => {
  assert.deepEqual(progress([{ stage: 'Materials' }, task, { stage: 'Done' }]), {
    count: 2,
    done: 1,
    percent: 50,
  });
  assert.equal(progress([]).percent, 0);
});

test('Reject unsafe links, duplicate identifiers and invalid data', () => {
  assert.deepEqual(readBoard(JSON.stringify([task])), [task]);
  for (const data of [[{ ...task, link: 'javascript:alert(1)' }], [task, task], [{}], {}]) {
    assert.throws(() => readBoard(JSON.stringify(data)));
  }
});
