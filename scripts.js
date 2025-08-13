const {
  select,
  selectAll,
  range,
  min,
  max,
  scaleThreshold,
  scaleBand,
  axisBottom,
  axisLeft,
  axisTop,
  axisRight,
  scalePoint,
  format,
  scaleLinear,
  pairs
} = d3;

const DATA_URL = 'https://raw.githubusercontent.com/freeCodeCamp/ProjectReferenceData/master/global-temperature.json';

const margin = {
  top: 10,
  right: 20,
  bottom: 70,
  left: 90
};

const months = [
  'January',
  'Febuary',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'November',
  'December'
];

async function draw() {
  const {
    baseTemperature,
    monthlyVariance
  } = await d3.json(DATA_URL);

  const svg = select('#heatmap');
  svg.selectAll('*').remove();

  const wrap = svg.node()
    .parentElement.getBoundingClientRect();

  const fullWidth = Math.max(700, wrap.width);
  const fullHeight = Math.max(420, Math.min(620, wrap.width * 0.45));

  const width = fullWidth - margin.left - margin.right;
  const height = fullHeight - margin.top - margin.bottom;

  svg
    .attr('viewBox', `0 0 ${fullWidth} ${fullHeight}`)
    .attr('preserveAspectRatio', 'xMidYMid meet');

  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);

  const years = Array.from(new Set(monthlyVariance.map(d => d.year)));
  const yearMin = min(years);
  const yearMax = max(years);

  const cellWidth = width / years.length;
  const cellHeight = height / 12;

  //temperature scale
  const temps = monthlyVariance.map(d => baseTemperature + d.variance);
  const tMin = min(temps);
  const tMax = max(temps);

  //color pallete
  const color = scaleThreshold()
    .domain(range(tMin, tMax, (tMax - tMin) / 9))
    .range([
      '#313695',
      '#4575b4',
      '#74add1',
      '#abd9e9',
      '#e0f3f8',
      '#fee090',
      '#fdae61',
      '#f46d43',
      '#d73027',
      '#a50026'
    ]);

    // Scales
  const xScale = scaleBand()
    .domain(years)
    .range([0, width]);

  const yScale = scaleBand()
    .domain(range(0, 12)) // 0-11 months
    .range([0, height]);

  // Axis
  const xAxis = axisBottom(
    scaleLinear()
    .domain([yearMin, yearMax])
    .range([0, width])
  )
  .tickFormat(format('d'))
  .ticks(Math.floor(width / 80));

  g.append('g')
    .attr('id', 'x-axis')
    .attr('transform', `translate(0,${height})`)
    .call(xAxis);

  const yAxis = axisLeft(
    scalePoint()
    .domain(months)
    .range([0, height])
  );

  g.append('g')
    .attr('id', 'yaxis')
    .call(yAxis);

  //Cells
  const tooltip = select('#tooltip');

  g.selectAll('rect.cell')
    .data(monthlyVariance)
    .join('rect')
    .attr('class', 'cell')
    .attr('data-month', d => d.month - 1) //Zero based
    .attr('data-year', d => d.year)
    .attr('data-temp', d => (baseTemperature = d.variance))
    .attr('x', d => xScale(d.year))
    .attr('y', d => yScale(d.month - 1))
    .attr('width', cellWidth)
    .attr('height', cellHeight)
    .attr('fill', d => color(
      baseTemperature + d.variance))
    .on('mouseenter', function (event, d) {
      const temp = (baseTemperature + d.variance).toFixed(2);
      tooltip
        .classed('show', true)
        .attr('data-year', d.year)
        .html(`${d.year} • ${months[d.month - 1]}<br>${temp}°C (${d.variance.toFixed(2)}°C)`)
        .style('left', (event.clientX) + 'px')
        .style('top', (event.clientY) + 'px')
        .attr('aria-hidden', 'false');
    })
    .on('mouseleave', () => {
      tooltip.classed('show', false).attr('aria-hidden', 'true');
    });

    // legend position below the chart
    const legendWidth = Math.min(500, width);
    const legendHeight = 40;
    const legendX = scaleLinear()
      .domain([tMin, tMax])
      .range([0, legendWidth]);

    const thresholds = color.domain();
    const legendRects = thresholds.slice(0);
    legendRects.push(tMax);

    const legend = g.append('g')
      .attr('id', 'legend')
      .attr('transform', `translate(${(width - legendWidth)/2}, ${height + 40})`);

    legend.selectAll('rect')
      .data(pairs([tMin, ...legendRects]))
      .join('rect')
      .attr('x', d => legendX(d[0]))
      .attr('y', 0)
      .attr('width', d => legendX(d[1]) - legendX(d[0]))
      .attr('height', 10)

      .attr('fill', d => color((d[0] + d[1]) / 2));

      const legendAxis = axisBottom(legendX)
        .tickValues([tMin, ...thresholds, tMax])
        .tickFormat(d => d.toFixed(1));

      legend.append('g')
        .attr('transform', 'translate(0, 10)')
        .call(legendAxis)
        .selectAll('text')
        .attr('dy', 14);

}

//initial draw + basic redraw on resize
window.addEventListener('DOMContentLoaded', draw);

window.addEventListener('resize', () => {
  //debounce for mobile
  clearTimeout(window.__heatmapResizeTimer);
  window.__heatmapResizeTimer = setTimeout(draw, 150)
});