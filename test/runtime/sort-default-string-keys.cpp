// `sort()` with no comparator orders by ToString, and ToString of a string is
// that string. Comparing copies cost two heap allocations a comparison once a
// string outgrows the small-string buffer, so this pins the allocations a
// default sort of long strings makes to the sort's own bookkeeping, a count
// that does not grow with the number of comparisons.
#include "gea_runtime.h"
#include <cassert>
#include <cstdlib>
#include <string>

static bool countAllocations = false;
static std::size_t allocations = 0;
void* operator new(std::size_t size) {
  if (countAllocations) ++allocations;
  if (void* memory = std::malloc(size ? size : 1)) return memory;
  throw std::bad_alloc();
}
void operator delete(void* memory) noexcept { std::free(memory); }
void operator delete(void* memory, std::size_t) noexcept { std::free(memory); }

static std::string word(unsigned seed) {
  return "https://example.com/assets/images/" + std::to_string(seed * 2654435761u % 1000003u);
}

template <typename E, typename Make>
static std::size_t sortAllocations(int size, const Make& make) {
  auto array = gea::makeRef<gea::ArrayObject<E>>();
  for (int i = 0; i < size; ++i) array->push(make(unsigned(i)));
  allocations = 0;
  countAllocations = true;
  gea::runtime::array::sortDefault(array);
  countAllocations = false;
  return allocations;
}

int main() {
  const auto plain = [](unsigned i) { return word(i); };
  const auto boxed = [](unsigned i) { return gea::Value::box(gea::Value::Tag::String, word(i)); };
  for (int size : {64, 4096}) {
    // A merge sort of 4096 elements makes tens of thousands of comparisons.
    assert(sortAllocations<std::string>(size, plain) <= 32);
    assert(sortAllocations<gea::Value>(size, boxed) <= 32);
  }

  // Past the shared prefix, U+FFFF sorts after U+1F600: its code unit is
  // larger than the high surrogate the astral character begins with.
  const std::string prefix = word(7);
  auto words = gea::arrayOf<std::string>({prefix + "\xEF\xBF\xBF", prefix + "\xF0\x9F\x98\x80", prefix + "b", prefix});
  gea::runtime::array::sortDefault(words);
  assert(words->at(0) == prefix && words->at(1) == prefix + "b");
  assert(words->at(2) == prefix + "\xF0\x9F\x98\x80" && words->at(3) == prefix + "\xEF\xBF\xBF");

  auto mixed = gea::arrayOf<gea::Value>({gea::Value::box(gea::Value::Tag::String, std::string("b")),
                                         gea::Value::box(gea::Value::Tag::Number, 10.0), gea::Value(),
                                         gea::Value::box(gea::Value::Tag::String, std::string("10a")),
                                         gea::Value::box(gea::Value::Tag::Number, 9.0)});
  gea::runtime::array::sortDefault(mixed);
  assert(mixed->at(0).as<double>() == 10.0 && mixed->at(1).as<std::string>() == "10a");
  assert(mixed->at(2).as<double>() == 9.0 && mixed->at(3).as<std::string>() == "b");
  assert(mixed->at(4).tag() == gea::Value::Tag::Undefined);
}
