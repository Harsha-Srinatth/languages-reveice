import { Component } from 'react';

/** Shown if a page breaks, in place of a blank screen. */
export default class Crash extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error) { console.error(error); }
  render() {
    if (!this.state.broken) return this.props.children;
    return <main className="empty"><h1>This page stopped working</h1><p>Your progress is saved. Load it again to continue.</p><button className="btn btn-main" onClick={() => location.assign('/')}>Load Roz again</button></main>;
  }
}
