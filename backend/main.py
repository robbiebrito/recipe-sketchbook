from pathlib import Path
from secrets import token_urlsafe

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


class Recipe(BaseModel):
    title: str
    category: str
    servings: int
    yield_label: str | None = None
    source_url: str | None = None
    ingredients: list[str]
    preview_ingredients: list[str]
    steps: list[str]


app = FastAPI(title="Recipe Sketchbook")


@app.get("/api/recipes/pudim")
def get_pudim() -> Recipe:
    return Recipe(
        title="Pudim de baunilha",
        category="Sobremesa",
        servings=4,
        preview_ingredients=["Açúcar", "Água", "Leite", "Ovos", "Baunilha"],
        ingredients=[
            "Calda: 4 colheres (sopa) de açúcar e 1 colher (sopa) de água",
            "250 ml de leite",
            "2 ovos",
            "3 colheres (sopa) de açúcar",
            "½ colher (chá) de essência ou extrato de baunilha",
        ],
        steps=[
            "Aqueça o açúcar da calda com a água até dourar. Divida entre 4 potinhos pequenos.",
            "Aqueça o leite com o açúcar do pudim sem ferver. Bata levemente os ovos com a baunilha.",
            "Misture o leite morno aos ovos devagar, coe e despeje sobre a calda.",
            "Cubra com papel-alumínio e asse em banho-maria a 150 °C por 30 a 35 min. Ou cozinhe no vapor, em fogo baixo, por 15 min e deixe descansar por mais 15 min com o fogo desligado.",
            "Gele por pelo menos 3 horas antes de desenformar.",
        ],
    )


recipes = {
    "mochi-de-sorvete": Recipe(
        title="Mochi de sorvete",
        category="Sobremesa",
        servings=8,
        yield_label="6 a 8 unidades",
        preview_ingredients=["Sorvete de morango", "Farinha de arroz glutinoso", "Açúcar", "Água", "Amido de milho (opcional)"],
        ingredients=[
            "6 a 8 bolas pequenas de sorvete de morango",
            "100 g de farinha de arroz glutinoso (mochiko ou shiratamako)",
            "50 g de açúcar",
            "150 ml de água",
            "Amido de milho ou farinha de arroz glutinoso para polvilhar",
        ],
        steps=[
            "Congele as bolas de sorvete por pelo menos 1 hora.",
            "Misture a farinha, o açúcar e a água em uma tigela própria para micro-ondas.",
            "Cubra e aqueça por 1 min em potência média. Mexa e aqueça por mais 1 min, até a massa ficar translúcida e pegajosa.",
            "Abra a massa morna numa bancada bem polvilhada, com cerca de 3 mm de espessura. Corte círculos de 8 a 10 cm.",
            "Envolva cada bola de sorvete com um disco de massa, aperte as bordas e congele por mais 30 min.",
        ],
    ),
    "sorvete-de-morango": Recipe(
        title="Sorvete de morango",
        category="Sobremesa",
        servings=4,
        preview_ingredients=["Morangos", "Creme de leite fresco", "Leite condensado"],
        ingredients=["300 g de morangos", "200 ml de creme de leite fresco", "100 g de leite condensado"],
        steps=[
            "Lave os morangos e retire as folhas.",
            "Bata os morangos, o creme de leite e o leite condensado no liquidificador.",
            "Coloque em um pote tampado e congele por pelo menos 6 horas.",
        ],
    ),
    "panqueca-japonesa-com-morango": Recipe(
        title="Suflê de Morango",
        category="Sobremesa",
        servings=1,
        yield_label="3 panquecas",
        source_url="https://www.justonecookbook.com/souffle-pancake/",
        preview_ingredients=["Ovos", "Leite", "Baunilha", "Farinha de trigo", "Fermento", "Açúcar", "Óleo", "Água", "Morangos", "Chantili"],
        ingredients=[
            "2 ovos grandes",
            "1½ colher (sopa) de leite integral",
            "¼ de colher (chá) de extrato de baunilha",
            "¼ de xícara de farinha de trigo para bolos",
            "½ colher (chá) de fermento químico",
            "2 colheres (sopa) de açúcar",
            "1 colher (sopa) de óleo neutro para untar",
            "2 colheres (sopa) de água para o vapor",
            "Morangos frescos e chantili a gosto",
        ],
        steps=[
            "Separe os ovos e leve as claras ao freezer por 15 min. Bata as gemas com o leite e a baunilha e incorpore a farinha e o fermento peneirados.",
            "Bata as claras, juntando o açúcar aos poucos, até formar picos firmes. Incorpore à massa com delicadeza, em três adições.",
            "Em uma frigideira antiaderente levemente untada, faça três montinhos de massa em fogo baixo. Acrescente mais massa por cima para dar altura.",
            "Coloque 1 colher de água no espaço livre da frigideira, tampe e cozinhe por 6 a 7 min. Vire com cuidado, junte a água restante e cozinhe tampado por mais 4 a 5 min.",
            "Sirva na hora com morangos frescos e chantili.",
        ],
    ),
    "bolo-de-banana": Recipe(
        title="Bolo de banana",
        category="Bolo",
        servings=8,
        preview_ingredients=["Bananas", "Ovos", "Açúcar", "Óleo", "Farinha de trigo", "Fermento"],
        ingredients=["3 bananas maduras", "2 ovos", "½ xícara de açúcar", "¼ de xícara de óleo",
                     "1½ xícara de farinha de trigo", "1 colher (sopa) de fermento em pó"],
        steps=[
            "Amasse as bananas e misture com os ovos, o açúcar e o óleo.",
            "Incorpore a farinha e, por último, o fermento.",
            "Despeje em uma forma untada e asse a 180 °C por cerca de 35 minutos.",
        ],
    ),
}


@app.get("/api/recipes/{slug}")
def get_recipe(slug: str) -> Recipe:
    recipe = recipes.get(slug)
    if recipe is None:
        raise HTTPException(status_code=404, detail="Receita não encontrada")
    return recipe


class BookSession(BaseModel):
    favorites: list[str] = Field(default_factory=list)
    ingredients: list[str] = Field(default_factory=list)


class FavoriteUpdate(BaseModel):
    favorite: bool


class IngredientsUpdate(BaseModel):
    ingredients: list[str] = Field(max_length=100)


book_sessions: dict[str, BookSession] = {}


def get_book_session(request: Request, response: Response) -> BookSession:
    token = request.cookies.get("sketchbook_session")
    if token and token in book_sessions:
        return book_sessions[token]

    token = token_urlsafe(24)
    session = BookSession()
    book_sessions[token] = session
    response.set_cookie("sketchbook_session", token, httponly=True, samesite="lax")
    return session


@app.get("/api/session")
async def read_book_session(request: Request, response: Response) -> BookSession:
    return get_book_session(request, response)


@app.put("/api/session/favorites/{slug}")
async def save_favorite(slug: str, update: FavoriteUpdate, request: Request, response: Response) -> BookSession:
    if slug != "pudim" and slug not in recipes:
        raise HTTPException(status_code=404, detail="Receita não encontrada")

    session = get_book_session(request, response)
    favorites = dict.fromkeys(session.favorites)
    if update.favorite:
        favorites[slug] = None
    else:
        favorites.pop(slug, None)
    session.favorites = list(favorites)
    return session


@app.put("/api/session/ingredients")
async def save_ingredients(update: IngredientsUpdate, request: Request, response: Response) -> BookSession:
    ingredients: dict[str, str] = {}
    for item in update.ingredients:
        name = item.strip()
        if len(name) > 100:
            raise HTTPException(status_code=422, detail="Use até 100 caracteres por ingrediente")
        if name:
            ingredients.setdefault(name.casefold(), name)

    session = get_book_session(request, response)
    session.ingredients = list(ingredients.values())
    return session


frontend = Path(__file__).resolve().parents[1] / "dist"
if frontend.is_dir():
    app.mount("/", StaticFiles(directory=frontend, html=True), name="frontend")
