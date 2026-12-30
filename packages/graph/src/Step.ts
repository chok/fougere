export class Step<N> {
  constructor(readonly name: N, private readonly from?: Step<N>) {}

  path(): N[] {
    const path: N[] = [];
    for (let step: Step<N> | undefined = this; step; step = step.from) path.push(step.name);

    return path.reverse();
  }
}
