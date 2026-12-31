# TraceHarbor

![Engine](https://img.shields.io/badge/JavaScript-Browser-126459) · [Run from a terminal](#run-from-a-terminal) · [Animated walkthrough](#local-walkthrough)

Find where a distributed request spends time when services run in parallel.

![TraceHarbor waterfall of eight spans showing a 480 ms request, five active spans at peak and 57 ms of gateway self time](./preview.png)

**[Download app ZIP](https://github.com/bini804/TraceHarbor/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a modern browser. The example runs offline immediately.

## Try it

1. Select **Gateway**. Its children cover 423 of the request's 480 ms. This leaves 57 ms of self time.
2. Select **Database**. Its 168 ms of self time makes it the largest single contributor in the sample.
3. Change the budget from 400 to 500 and choose **Analyze request**. The same trace now finishes 20 ms under budget.
4. Replace the input with this smaller trace and inspect the parent. It has 10 ms of self time because the two children overlap.

```text
1,-,Gateway,0,100
2,1,Search,10,80
3,1,Stock,40,100
```

## How it works

Enter one row per span in the order ID, parent ID, service, start and end. Use a single dash as the root's parent. Times are integer milliseconds from 0 to 10,000,000. Use unique IDs and keep every child within its parent. The parser accepts up to 150 spans without headers or embedded commas.

The engine validates the tree, sorts siblings and subtracts the union of each span's direct child intervals. A sweep over start and end events measures concurrency, including the callers. Intervals touching at one endpoint do not overlap. The sort costs O(n log n) with O(n) storage. Summed service self time can exceed wall time when work overlaps.

This is an offline trace inspector. It expects synchronized timestamps and cannot infer CPU usage or causality from timing alone. **Export JSON** saves the computed report.

## Test and extend

Run `node --test test.cjs` from this folder with Node.js 20 or newer. No package installation is needed. See [engine.js](./engine.js) for validation, aggregation and timing logic, [app.js](./app.js) for interactions and [style.css](./style.css) for layout.

## Local walkthrough

![Animated walkthrough of TraceHarbor showing latency budget with synthetic data](./tour.gif)

[Open the second screenshot](./example.png)

### Run from a terminal

Use Git and Python 3.10 or newer. Python serves the static files on your computer. The calculations run in your browser. On Windows you can replace `python` with `py`.

```sh
git clone https://github.com/bini804/TraceHarbor.git
cd TraceHarbor
python -m http.server 8180 --bind 127.0.0.1
```

Visit [localhost on port 8180](http://127.0.0.1:8180/). Stop the server with Ctrl+C. With Node.js 20 or newer, run the tests from the same folder.

```sh
node --test test.cjs
```

### Architecture

```mermaid
flowchart LR
    A["Request spans"] --> B["Timing analysis"]
    B --> C["Latency budget"]
```

