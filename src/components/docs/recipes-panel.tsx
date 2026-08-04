import { Link } from "@tanstack/react-router"

import { CodeSnippet } from "@/components/docs/code-snippet"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { SDK_RECIPES } from "@/lib/docs/recipes"
import type { ResourceName } from "@/lib/docs/types"
import type { AppSearch } from "@/lib/search"

type RecipesPanelProps = {
  competition: AppSearch["competition"]
  season: number
  onOpenPlayground: (resource: ResourceName, method: string) => void
}

export function RecipesPanel({
  competition,
  season,
  onOpenPlayground,
}: RecipesPanelProps) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-heading text-xl font-semibold tracking-tight">
          Task recipes
        </h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Copyable patterns for common EuroLeague data tasks. Each recipe lists
          request cost, runtime support, and a playground deep link. Competition{" "}
          <code>{competition}</code> and season <code>{season}</code> apply in
          the header when you open the playground.
        </p>
      </div>

      <div className="grid gap-4">
        {SDK_RECIPES.map((recipe) => (
          <Card key={recipe.id}>
            <CardHeader>
              <CardTitle className="text-base">{recipe.title}</CardTitle>
              <CardDescription>{recipe.summary}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-foreground">Returns</dt>
                  <dd className="text-muted-foreground">{recipe.returns}</dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">Request cost</dt>
                  <dd className="text-muted-foreground">
                    {recipe.requestCost}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">Runtime</dt>
                  <dd className="text-muted-foreground">{recipe.runtime}</dd>
                </div>
                <div>
                  <dt className="font-medium text-foreground">
                    Common failure
                  </dt>
                  <dd className="text-muted-foreground">
                    {recipe.commonFailure}
                  </dd>
                </div>
              </dl>
              <CodeSnippet code={recipe.code} />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    onOpenPlayground(recipe.resource, recipe.method)
                  }
                >
                  Try in playground
                </Button>
                <Link
                  to="/docs"
                  search={{
                    competition,
                    season,
                    tab: "reference",
                    resource: recipe.resource,
                  }}
                  className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted"
                >
                  Method reference
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  )
}
