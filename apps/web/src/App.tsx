import { useEffect, useState } from "react";
import { loadCrmViewModel, type CrmViewModel } from "./data/api-crm";
import { dashboardMetrics, leadRows, selectedLead, selectedLeadEvents } from "./data/sample-crm";

const navigation = ["Leads", "Clients", "Projects", "Cold Targets", "Activities", "Tasks", "Documents", "Content", "Price Table"];
const filters = ["All", "KP sent", "Needs info", "Manual price", "Won"];

const fallbackViewModel: CrmViewModel = {
  dashboardMetrics,
  leadRows,
  selectedLead,
  selectedLeadEvents
};

export function App() {
  const [viewModel, setViewModel] = useState<CrmViewModel>(fallbackViewModel);
  const [syncState, setSyncState] = useState<"fallback" | "loaded" | "error">("fallback");

  useEffect(() => {
    let active = true;

    loadCrmViewModel()
      .then((nextViewModel) => {
        if (active) {
          setViewModel(nextViewModel);
          setSyncState("loaded");
        }
      })
      .catch(() => {
        if (active) {
          setSyncState("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">R</div>
          <div>
            <strong>Reyzbikh CRM</strong>
            <span>Architecture office OS</span>
          </div>
        </div>
        <nav className="nav">
          {navigation.map((item) => (
            <div className={item === "Leads" ? "nav-item active" : "nav-item"} key={item}>
              <span className="dot" />
              {item}
            </div>
          ))}
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="page-title">
            <h1>Leads</h1>
            <p>Единая рабочая таблица: входящие заявки, КП, follow-up и переход в проект.</p>
          </div>
          <div className="header-actions">
            <span className={`sync-state ${syncState}`}>
              {syncState === "loaded" ? "API synced" : syncState === "error" ? "Fallback data" : "Loading API"}
            </span>
            <button>Export Excel</button>
            <button>Import</button>
            <button className="primary">New Lead</button>
          </div>
        </header>

        <section className="workspace">
          <div className="kpis">
            {viewModel.dashboardMetrics.map((metric) => (
              <div className="kpi" key={metric.label}>
                <div className="label">{metric.label}</div>
                <div className="value">{metric.value}</div>
                <div className="hint">{metric.hint}</div>
              </div>
            ))}
          </div>

          <div className="content-grid">
            <section className="panel">
              <div className="panel-head">
                <h2>Lead pipeline</h2>
                <div className="filters">
                  {filters.map((filter) => (
                    <span className={filter === "All" ? "pill active" : "pill"} key={filter}>
                      {filter}
                    </span>
                  ))}
                </div>
              </div>
              <table>
                <thead>
                  <tr>
                    <th className="col-id">ID</th>
                    <th>Client</th>
                    <th className="col-request">Request</th>
                    <th className="col-bgf">BGF</th>
                    <th className="col-status">Status</th>
                    <th className="col-task">Next task</th>
                    <th className="col-owner">Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {viewModel.leadRows.map((lead) => (
                    <tr className={lead.selected ? "selected" : undefined} key={lead.id}>
                      <td>{lead.id}</td>
                      <td>
                        {lead.client}
                        <br />
                        <span className="muted">{lead.meta}</span>
                      </td>
                      <td>{lead.request}</td>
                      <td>{lead.bgf}</td>
                      <td>
                        <span className={`status ${lead.statusTone}`}>{lead.status}</span>
                      </td>
                      <td>
                        {lead.nextTask}
                        <br />
                        <span className="muted">{lead.nextTaskDate}</span>
                      </td>
                      <td>{lead.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <aside className="detail">
              <section className="panel entity-card">
                <div className="entity-top">
                  <div>
                    <h2>{viewModel.selectedLead.title}</h2>
                    <p>{viewModel.selectedLead.subtitle}</p>
                  </div>
                  <span className="status sent">{viewModel.selectedLead.status}</span>
                </div>
                <div className="fields">
                  {viewModel.selectedLead.fields.map((field) => (
                    <div className={field.full ? "field full" : "field"} key={field.label}>
                      <label>{field.label}</label>
                      <div className="input-like">{field.value}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="panel section-list">
                <div className="tabs">
                  <div className="tab active">Activities</div>
                  <div className="tab">Tasks</div>
                  <div className="tab">Documents</div>
                </div>
                <div className="timeline">
                  {viewModel.selectedLeadEvents.map((event) => (
                    <div className="event" key={event.title}>
                      <strong>{event.title}</strong>
                      <span>{event.description}</span>
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </section>
      </main>
    </div>
  );
}
