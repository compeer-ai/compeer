import { useParams } from "@solidjs/router";
import { useTopologyContext } from "../components/Topology";
import type { ExposedServiceTopology } from "./useTopology";

export interface ExposedServiceSummary {
  name: string;
  layerCount: number;
}

export interface RepositoryLink {
  name: string;
  description: string;
  methods: string[];
}

function includes(value: string, query: string): boolean {
  return value.toLowerCase().includes(query);
}

export function useWrangledTopology() {
  const params = useParams();
  const { topology } = useTopologyContext();

  function currentService(): ExposedServiceTopology | null {
    const current = topology();
    if (!current) {
      return null;
    }
    return current.exposedServices[params.exposedService ?? ""] ?? null;
  }

  function exposedServices(query: string): ExposedServiceSummary[] {
    const current = topology();
    if (!current) {
      return [];
    }
    const normalized = query.trim().toLowerCase();
    return Object.entries(current.exposedServices)
      .filter(function ([name]) {
        return includes(name, normalized);
      })
      .map(function ([name, service]) {
        return {
          name,
          layerCount: Object.keys(service.layers).length,
        };
      });
  }

  function layers(query: string): string[] {
    const service = currentService();
    if (!service) {
      return [];
    }
    const normalized = query.trim().toLowerCase();
    return Object.keys(service.layers).filter(function (layer) {
      return includes(layer, normalized);
    });
  }

  function utilities(query: string): string[] {
    const service = currentService();
    if (!service) {
      return [];
    }
    const normalized = query.trim().toLowerCase();
    return Object.keys(service.utilities).filter(function (utility) {
      return includes(utility, normalized);
    });
  }

  function repositories(query: string): RepositoryLink[] {
    const service = currentService();
    if (!service) {
      return [];
    }
    const normalized = query.trim().toLowerCase();
    return Object.entries(service.repositories)
      .map(function ([name, repository]): RepositoryLink {
        const methods = repository.methods;
        let description: string;
        if (repository.documentation) {
          description = repository.documentation;
        } else if (methods.length > 0) {
          description = `Methods: ${methods.join(", ")}`;
        } else {
          description = "Repository";
        }
        return { name, description, methods };
      })
      .filter(function (repository) {
        const values = [repository.name, repository.description].concat(
          repository.methods,
        );
        return values.some(function (value) {
          return includes(value, normalized);
        });
      });
  }

  function documentation(): string | null {
    const service = currentService();
    if (!service) {
      return null;
    }
    if (params.utility) {
      const utility = service.utilities[params.utility];
      if (utility?.documentation) {
        return utility.documentation;
      }
    }
    if (params.layer) {
      const layer = service.layers[params.layer];
      if (layer?.documentation) {
        return layer.documentation;
      }
    }
    return service.documentation ?? null;
  }

  function playgroundInput(): unknown {
    const service = currentService();
    if (!service) {
      return null;
    }
    if (params.utility) {
      const utility = service.utilities[params.utility];
      if (utility) {
        return utility.input;
      }
    }
    if (params.layer) {
      const layer = service.layers[params.layer];
      if (layer) {
        return layer.input;
      }
    }
    return null;
  }

  return {
    exposedServices,
    layers,
    utilities,
    repositories,
    documentation,
    playgroundInput,
  };
}
