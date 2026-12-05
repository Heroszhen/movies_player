<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\Repository\MovieRepository;
use Doctrine\ORM\Tools\Pagination\Paginator;
use ApiPlatform\Doctrine\Orm\Paginator as ApiPaginator;

class GetMoviesByCategoryState implements ProviderInterface
{
    public function __construct(
        private readonly MovieRepository $movieRepository,
    ) {
    }

    public function provide(Operation $operation, array $uriVariables = [], array $context = []): ApiPaginator
    {
        $filters = $context['filters'] ?? [];
        $page = (int) ($filters['page'] ?? 1);
        $keywords = $filters['keywords'] ?? null;

        $qb = $this->movieRepository->getMoviesByCategories($filters['categories'] ?? [], $keywords, $page);

        return new ApiPaginator(new Paginator($qb->getQuery()));
    }
}
